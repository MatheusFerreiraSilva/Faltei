import { useCallback, useEffect, useMemo, useState } from 'react';
import { handleFirestoreError, OperationType } from '../lib/erros';
import {
  collection,
  db,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from '../lib/nuvem';
import { CATALOGO_2026_2, SEMESTRE_2026_2 } from '../data/seed2026_2';
import { gravar } from '../lib/gravacao';
import {
  BlocoAula,
  CatalogoDisciplina,
  SemestreConfig,
  UserMateria,
} from '../types/domain';
import { countScheduledMeetings, normalizeBlocosFromHorarios } from '../utils/attendance';
import { isStale2026Catalog } from '../utils/catalogMatcher';
import { sanitizarLimiteFixo } from '../utils/regra';
import { comRegras, lerReserva, mudarReserva, recusado, Reserva, soRegra, usaNovidade, versaoAntiga } from '../utils/reserva';
import { resolveDisciplinaKey, slugifyDisciplinaNome } from '../utils/disciplinaKey';
import { lerCopia } from './copiaLocal';
import { LocalStateSnapshot, patchLocalState } from './localState';
import { buildMateriaFromCatalogo, generateDocId, sanitizeHorariosList } from './materiaFactory';
import { ComunidadeStore } from './useComunidadeStore';
import { SessionStore } from './useSessionStore';
import { subscribeUserCollection } from './userCollection';

/** Semestre vigente, catálogo oficial e matérias do usuário. */
export function useGradeStore(
  { authReady, firebaseUser, userProfile }: SessionStore,
  {
    applyLocalEnrollment,
    ensureCommunityEnrollment,
    leaveCommunityEnrollment,
    syncedKeysRef,
  }: ComunidadeStore
) {
  const [semestreConfig, setSemestreConfig] = useState<SemestreConfig>(SEMESTRE_2026_2);
  const [catalogo, setCatalogo] = useState<CatalogoDisciplina[]>(CATALOGO_2026_2);
  // Até a nuvem responder, o catálogo na tela é o que veio no app: não serve para dizer que um horário mudou.
  const [daNuvem, setDaNuvem] = useState(false);
  const [doServidor, setMaterias] = useState<UserMateria[]>([]);
  const uid = firebaseUser?.uid;
  // Regras de falta que o servidor recusou: valem na tela e no cálculo, por cima do que ele tem.
  const [guardadas, setGuardadas] = useState<NonNullable<Reserva['regras']>>({});
  useEffect(() => setGuardadas(uid ? (lerReserva(uid).regras ?? {}) : {}), [uid]);
  const materias = useMemo(() => comRegras(doServidor, guardadas), [doServidor, guardadas]);
  const guardarRegras = useCallback(
    (novas: Record<string, Partial<UserMateria> | undefined>) => {
      if (!uid) return;
      const juntas = { ...lerReserva(uid).regras, ...novas };
      const regras = Object.fromEntries(Object.entries(juntas).filter(([, r]) => r)) as Record<string, Partial<UserMateria>>;
      mudarReserva(uid, { regras });
      setGuardadas(regras);
    },
    [uid]
  );
  // Uma nova tentativa por abertura: quando as regras do banco forem publicadas, vai sozinho.
  useEffect(() => {
    if (!authReady || !uid) return;
    for (const [id, regra] of Object.entries(lerReserva(uid).regras ?? {}))
      updateDoc(doc(db, 'users', uid, 'materias', id), { ...regra, updatedAt: serverTimestamp() }).then(
        () => guardarRegras({ [id]: undefined }),
        // Matéria excluída em outro aparelho: a regra dela não serve mais.
        (e: unknown) => (e as { code?: string }).code === 'not-found' && guardarRegras({ [id]: undefined })
      );
  }, [authReady, guardarRegras, uid]);
  /** Grava matérias; se o servidor recusar a regra por número de faltas, grava sem ela e guarda aqui. */
  const gravarComReserva = useCallback(
    async (lista: UserMateria[], enviar: (l: UserMateria[]) => Promise<unknown>) => {
      try {
        await enviar(lista);
      } catch (causa) {
        if (!recusado(causa) || !lista.some(usaNovidade)) throw causa;
        await enviar(lista.map(versaoAntiga));
        guardarRegras(Object.fromEntries(lista.filter(usaNovidade).map((m) => [m.id, soRegra(m)])));
      }
    },
    [guardarRegras]
  );
  const [loadingData, setLoadingData] = useState(true);

  // Shared config & catalog listeners (authenticated only per Firestore rules)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const configRef = doc(db, 'config', 'semestre_atual');
    const unsubConfig = onSnapshot(
      configRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as SemestreConfig;
          if (data?.id && data?.dataInicio && data?.dataFim) {
            setSemestreConfig(data);
          }
        }
      },
      (error) => {
        console.warn('Config listener warning:', error.message);
      }
    );

    const catCol = collection(db, 'catalogo_disciplinas');
    const unsubCat = onSnapshot(
      catCol,
      (snap) => {
        if (!snap.empty) {
          const docs = snap.docs.map((d) => d.data() as CatalogoDisciplina);
          if (!isStale2026Catalog(docs)) {
            setCatalogo(docs);
            setDaNuvem(true);
          }
        }
      },
      (error) => {
        console.warn('Catalog listener warning:', error.message);
      }
    );

    return () => {
      unsubConfig();
      unsubCat();
    };
  }, [authReady, firebaseUser]);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    // Com a última situação já na tela, não volta para o aviso de carregamento.
    setLoadingData(lerCopia()?.uid !== firebaseUser.uid);
    return subscribeUserCollection<UserMateria>(firebaseUser.uid, 'materias', (list) => {
      setMaterias(list);
      setLoadingData(false);
    });
  }, [authReady, firebaseUser]);

  const hydrateGrade = useCallback((snapshot: LocalStateSnapshot) => {
    setMaterias(snapshot.materias);
    if (snapshot.semestre) setSemestreConfig(snapshot.semestre);
    if (snapshot.catalogo?.length && !isStale2026Catalog(snapshot.catalogo)) {
      setCatalogo(snapshot.catalogo);
    }
    setLoadingData(false);
  }, []);

  /** Põe na grade do semestre vigente as matérias escolhidas, de um ou de vários períodos. */
  const importarMaterias = useCallback(
    async (ids: string[]) => {
      const uid = firebaseUser?.uid || 'local_preview';
      const escolhidas = new Set(ids);
      const toImport = catalogo.filter(
        (c) =>
          escolhidas.has(c.id) &&
          // Só o semestre vigente conta: quem repete a disciplina consegue adicioná-la de novo.
          !materias.some(
            (m) =>
              m.semestreId === semestreConfig.id && (m.catalogoId === c.id || m.nome === c.nome)
          )
      );
      if (toImport.length === 0) return 0;

      const defaultPct = userProfile?.percentualPadrao ?? 25;
      const built = toImport.map((c) => buildMateriaFromCatalogo(c, uid, semestreConfig, defaultPct));

      if (!firebaseUser) {
        const next = [...materias, ...built];
        const joined = built.filter(
          (b) => !materias.some((m) => resolveDisciplinaKey(m) === resolveDisciplinaKey(b))
        );
        setMaterias(next);
        patchLocalState({ materias: next });
        applyLocalEnrollment(
          {
            join: joined.map((b) => ({
              key: resolveDisciplinaKey(b),
              nome: b.nome,
              catalogoId: b.catalogoId,
            })),
          },
          semestreConfig.id
        );
        return built.length;
      }

      const pathPrefix = `users/${firebaseUser.uid}/materias`;
      try {
        const batch = writeBatch(db);
        for (const item of built) {
          batch.set(doc(db, pathPrefix, item.id), {
            ...item,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await gravar(batch.commit());
        for (const item of built) {
          const k = resolveDisciplinaKey(item);
          syncedKeysRef.current.add(`${firebaseUser.uid}:${k}`);
          void ensureCommunityEnrollment(
            firebaseUser.uid,
            k,
            item.nome,
            semestreConfig.id,
            item.catalogoId
          );
        }
        return built.length;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, pathPrefix);
      }
    },
    [applyLocalEnrollment, catalogo, ensureCommunityEnrollment, firebaseUser, materias, semestreConfig, syncedKeysRef, userProfile?.percentualPadrao]
  );

  const addMateria = useCallback(
    async (
      input: Omit<UserMateria, 'id' | 'userId' | 'semestreId' | 'createdAt' | 'updatedAt'>
    ) => {
      const uid = firebaseUser?.uid || 'local_preview';
      const id = generateDocId('mat');
      const encontros =
        input.encontrosTotaisSemestre ||
        Math.max(
          1,
          countScheduledMeetings(
            input.horarios,
            semestreConfig.dataInicio,
            semestreConfig.dataFim,
            semestreConfig.feriados
          )
        );
      const disciplinaKey = resolveDisciplinaKey({
        catalogoId: input.catalogoId,
        disciplinaKey: input.disciplinaKey,
        nome: input.nome,
      });
      const safeHorarios = sanitizeHorariosList(input.horarios);
      const computedBlocos: BlocoAula[] = (
        input.blocosAula && input.blocosAula.length > 0
          ? input.blocosAula
          : normalizeBlocosFromHorarios(safeHorarios, input.local || '', id)
      ).slice(0, 14);
      const payload: UserMateria = {
        id,
        userId: uid,
        ...(input.catalogoId ? { catalogoId: input.catalogoId.slice(0, 128) } : {}),
        disciplinaKey,
        semestreId: semestreConfig.id,
        nome: input.nome.trim().slice(0, 160) || 'Disciplina',
        local: (input.local || '').trim().slice(0, 160),
        periodo: input.periodo,
        horarios: safeHorarios,
        blocosAula: computedBlocos,
        regraModo: input.regraModo,
        cargaHorariaTotal: Math.max(1, Math.min(1000, Number(input.cargaHorariaTotal) || 32)),
        percentualLimite: Math.max(1, Math.min(99, Number(input.percentualLimite) || 25)),
        cotaIsoladaPorDia: Boolean(input.cotaIsoladaPorDia),
        encontrosTotaisSemestre: Math.max(1, Math.min(400, encontros)),
        ...sanitizarLimiteFixo(input),
      };

      if (!firebaseUser) {
        const next = [...materias, payload];
        setMaterias(next);
        patchLocalState({ materias: next });
        if (!materias.some((m) => resolveDisciplinaKey(m) === disciplinaKey)) {
          applyLocalEnrollment(
            { join: [{ key: disciplinaKey, nome: payload.nome, catalogoId: payload.catalogoId }] },
            semestreConfig.id
          );
        }
        return payload;
      }

      const path = `users/${firebaseUser.uid}/materias/${id}`;
      try {
        await gravar(
          gravarComReserva([payload], ([m]) =>
            setDoc(doc(db, 'users', firebaseUser.uid, 'materias', id), {
              ...m,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          )
        );
        syncedKeysRef.current.add(`${firebaseUser.uid}:${disciplinaKey}`);
        await ensureCommunityEnrollment(
          firebaseUser.uid,
          disciplinaKey,
          payload.nome,
          semestreConfig.id,
          payload.catalogoId
        );
        return payload;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [applyLocalEnrollment, ensureCommunityEnrollment, firebaseUser, gravarComReserva, materias, semestreConfig, syncedKeysRef]
  );

  const updateMateria = useCallback(
    async (materiaId: string, updates: Partial<UserMateria>) => {
      const existingMat = materias.find((m) => m.id === materiaId);
      const oldKey = existingMat ? resolveDisciplinaKey(existingMat) : null;
      const trimmedNome = updates.nome !== undefined ? updates.nome.trim().slice(0, 160) : '';
      const nextNome = trimmedNome || existingMat?.nome || 'Disciplina';
      const computedNewKey =
        existingMat && !existingMat.catalogoId && trimmedNome
          ? slugifyDisciplinaNome(nextNome)
          : updates.disciplinaKey || oldKey || undefined;

      if (!firebaseUser) {
        const next = materias.map((m) =>
          m.id === materiaId
            ? { ...m, ...updates, nome: nextNome, ...(computedNewKey ? { disciplinaKey: computedNewKey } : {}) }
            : m
        );
        setMaterias(next);
        patchLocalState({ materias: next });
        if (oldKey && computedNewKey && oldKey !== computedNewKey) {
          const stillHasOld = next.some((m) => resolveDisciplinaKey(m) === oldKey);
          const alreadyHadNew = materias.some((m) => resolveDisciplinaKey(m) === computedNewKey);
          applyLocalEnrollment(
            {
              leave: stillHasOld ? [] : [oldKey],
              join: alreadyHadNew ? [] : [{ key: computedNewKey, nome: nextNome }],
            },
            semestreConfig.id
          );
        }
        return;
      }

      const path = `users/${firebaseUser.uid}/materias/${materiaId}`;
      try {
        const sanitized: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (updates.nome !== undefined && trimmedNome) sanitized.nome = nextNome;
        if (computedNewKey) sanitized.disciplinaKey = computedNewKey;
        if (updates.local !== undefined) sanitized.local = updates.local.trim().slice(0, 160);
        if (updates.periodo !== undefined) sanitized.periodo = updates.periodo;
        if (updates.horarios !== undefined) {
          const slicedHorarios = sanitizeHorariosList(updates.horarios);
          sanitized.horarios = slicedHorarios;
          if (updates.blocosAula === undefined) {
            sanitized.blocosAula = normalizeBlocosFromHorarios(
              slicedHorarios,
              updates.local ?? existingMat?.local ?? '',
              materiaId
            ).slice(0, 14);
          }
        }
        if (updates.blocosAula !== undefined) {
          sanitized.blocosAula = updates.blocosAula.slice(0, 14);
        }
        if (updates.regraModo !== undefined) sanitized.regraModo = updates.regraModo;
        if (updates.cargaHorariaTotal !== undefined)
          sanitized.cargaHorariaTotal = Math.max(1, Math.min(1000, Number(updates.cargaHorariaTotal)));
        if (updates.percentualLimite !== undefined)
          sanitized.percentualLimite = Math.max(1, Math.min(99, Number(updates.percentualLimite)));
        if (updates.cotaIsoladaPorDia !== undefined)
          sanitized.cotaIsoladaPorDia = Boolean(updates.cotaIsoladaPorDia);
        if (updates.encontrosTotaisSemestre !== undefined)
          sanitized.encontrosTotaisSemestre = Math.max(
            1,
            Math.min(400, Number(updates.encontrosTotaisSemestre))
          );

        Object.assign(sanitized, sanitizarLimiteFixo(updates));

        const regra = soRegra(updates);
        const mudaRegra = updates.regraModo !== undefined;
        // Já havia uma regra guardada aqui: a nova entra no lugar na hora, sem esperar o servidor.
        if (mudaRegra && lerReserva(firebaseUser.uid).regras?.[materiaId]) guardarRegras({ [materiaId]: regra });
        const envio = updateDoc(doc(db, 'users', firebaseUser.uid, 'materias', materiaId), sanitized);
        if (mudaRegra) envio.then(() => guardarRegras({ [materiaId]: undefined }), () => {});
        await gravar(envio, mudaRegra ? { guardar: () => guardarRegras({ [materiaId]: regra }) } : {});
        if (oldKey && computedNewKey && oldKey !== computedNewKey) {
          const remaining = materias.map((m) =>
            m.id === materiaId ? { ...m, nome: nextNome, disciplinaKey: computedNewKey } : m
          );
          await leaveCommunityEnrollment(firebaseUser.uid, oldKey, remaining);
          await ensureCommunityEnrollment(
            firebaseUser.uid,
            computedNewKey,
            nextNome,
            semestreConfig.id,
            existingMat?.catalogoId
          );
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [applyLocalEnrollment, ensureCommunityEnrollment, firebaseUser, guardarRegras, leaveCommunityEnrollment, materias, semestreConfig.id]
  );

  const updateSemestreConfig = useCallback(
    async (nextConfig: SemestreConfig) => {
      if (!firebaseUser) {
        setSemestreConfig(nextConfig);
        patchLocalState({ semestre: nextConfig });
        return;
      }
      const path = 'config/semestre_atual';
      try {
        await setDoc(doc(db, 'config', 'semestre_atual'), {
          id: nextConfig.id.slice(0, 32),
          nome: nextConfig.nome.slice(0, 120),
          dataInicio: nextConfig.dataInicio,
          dataFim: nextConfig.dataFim,
          feriados: nextConfig.feriados.slice(0, 60),
          updatedAt: serverTimestamp(),
          updatedBy: firebaseUser.uid,
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [firebaseUser]
  );

  const publishCatalogUpdate = useCallback(
    async (nextSemestre: SemestreConfig, nextDisciplinas: CatalogoDisciplina[]) => {
      if (!firebaseUser) {
        setSemestreConfig(nextSemestre);
        setCatalogo(nextDisciplinas);
        patchLocalState({ semestre: nextSemestre, catalogo: nextDisciplinas });
        return;
      }
      try {
        for (let i = 0; i < nextDisciplinas.length; i += 400) {
          const batch = writeBatch(db);
          for (const item of nextDisciplinas.slice(i, i + 400)) {
            const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
            const itemBlocos =
              item.blocosAula && item.blocosAula.length > 0
                ? item.blocosAula.slice(0, 14)
                : normalizeBlocosFromHorarios(item.horarios, item.local || '', safeId);
            batch.set(doc(db, 'catalogo_disciplinas', safeId), {
              id: safeId,
              semestreId: nextSemestre.id.slice(0, 32),
              nome: item.nome.slice(0, 160),
              local: (item.local || '').slice(0, 160),
              periodo: item.periodo,
              horarios: item.horarios.slice(0, 7),
              blocosAula: itemBlocos,
              divisaoDiferente: Boolean(item.divisaoDiferente),
              cargaHorariaTotal: Math.max(1, Math.min(1000, item.cargaHorariaTotal)),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        }

        await setDoc(doc(db, 'config', 'semestre_atual'), {
          id: nextSemestre.id.slice(0, 32),
          nome: nextSemestre.nome.slice(0, 120),
          dataInicio: nextSemestre.dataInicio,
          dataFim: nextSemestre.dataFim,
          feriados: nextSemestre.feriados.slice(0, 60),
          updatedAt: serverTimestamp(),
          updatedBy: firebaseUser.uid,
        });

        // Só sai o que não existe mais, e por último: se a internet cair no meio, nada se perde.
        const nextIds = new Set(nextDisciplinas.map((d) => d.id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128)));
        const toDelete = catalogo.filter((c) => !nextIds.has(c.id));

        for (let i = 0; i < toDelete.length; i += 400) {
          const batch = writeBatch(db);
          for (const rem of toDelete.slice(i, i + 400)) {
            batch.delete(doc(db, 'catalogo_disciplinas', rem.id));
          }
          await batch.commit();
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'catalogo_disciplinas');
      }
    },
    [catalogo, firebaseUser]
  );

  /** Acerta ou acrescenta uma matéria só, sem mexer no resto do catálogo. */
  const salvarDisciplina = useCallback(
    async (d: CatalogoDisciplina) => {
      const horarios = sanitizeHorariosList(d.horarios);
      const item: CatalogoDisciplina = {
        id: d.id,
        semestreId: semestreConfig.id,
        nome: d.nome.trim().slice(0, 160),
        local: d.local.trim().slice(0, 160),
        periodo: d.periodo,
        horarios,
        blocosAula: normalizeBlocosFromHorarios(horarios, d.local, d.id).slice(0, 14),
        divisaoDiferente: new Set(horarios.map((h) => h.horas)).size > 1,
        cargaHorariaTotal: Math.max(1, Math.min(1000, d.cargaHorariaTotal)),
      };
      if (firebaseUser) {
        await setDoc(doc(db, 'catalogo_disciplinas', item.id), { ...item, updatedAt: serverTimestamp() });
        return;
      }
      const next = [...catalogo.filter((c) => c.id !== item.id), item];
      setCatalogo(next);
      patchLocalState({ catalogo: next });
    },
    [catalogo, firebaseUser, semestreConfig.id]
  );
  const tirarDisciplina = useCallback(
    async (id: string) => {
      if (firebaseUser) return deleteDoc(doc(db, 'catalogo_disciplinas', id));
      const next = catalogo.filter((c) => c.id !== id);
      setCatalogo(next);
      patchLocalState({ catalogo: next });
    },
    [catalogo, firebaseUser]
  );

  const applyDefaultPercentualAll = useCallback(
    async (percentual: number) => {
      const clamped = Math.max(1, Math.min(99, Math.round(percentual)));
      const doSemestre = materias.filter((m) => m.semestreId === semestreConfig.id);
      if (doSemestre.length === 0) return 0;

      if (!firebaseUser) {
        const next = materias.map((m) =>
          m.semestreId === semestreConfig.id ? { ...m, percentualLimite: clamped } : m
        );
        setMaterias(next);
        patchLocalState({ materias: next });
        return doSemestre.length;
      }

      const path = `users/${firebaseUser.uid}/materias`;
      try {
        const batch = writeBatch(db);
        for (const m of doSemestre) {
          batch.update(doc(db, path, m.id), {
            percentualLimite: clamped,
            updatedAt: serverTimestamp(),
          });
        }
        await gravar(batch.commit());
        return doSemestre.length;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    },
    [firebaseUser, materias, semestreConfig.id]
  );

  return {
    semestreConfig,
    catalogo,
    catalogoLido: !firebaseUser || daNuvem,
    materias,
    setMaterias,
    loadingData,
    hydrateGrade,
    gravarComReserva,
    guardarRegras,
    importarMaterias,
    addMateria,
    updateMateria,
    updateSemestreConfig,
    publishCatalogUpdate,
    salvarDisciplina,
    tirarDisciplina,
    applyDefaultPercentualAll,
  };
}

export type GradeStore = ReturnType<typeof useGradeStore>;
