import { useCallback, useRef, useState } from 'react';
import { doc, runTransaction, serverTimestamp, writeBatch } from 'firebase/firestore';
import { TURMA_ATIVA } from '../config';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AvisoColetivo,
  DisciplinaComunidade,
  SemAulaConsenso,
  UserMateria,
} from '../types/domain';
import {
  buildSemAulaConsensoId,
  resolveDisciplinaKey,
  sanitizeAuthorDisplayName,
} from '../utils/disciplinaKey';
import { LocalStateSnapshot, patchLocalState } from './localState';
import { SessionStore } from './useSessionStore';

/**
 * Dados coletivos da turma: inscritos, consenso de "sem aula" e avisos.
 * Os ouvintes e as ações de aviso ficam em `useTurma`, que depende da grade.
 */
export function useComunidadeStore({ firebaseUser, userProfile }: SessionStore) {
  const [comunidadeMap, setComunidadeMap] = useState<Record<string, DisciplinaComunidade>>({});
  const [semAulaConsensoMap, setSemAulaConsensoMap] = useState<Record<string, SemAulaConsenso>>({});
  const [rawAvisos, setRawAvisos] = useState<AvisoColetivo[]>([]);
  const [confirmedAvisoIds, setConfirmedAvisoIds] = useState<string[]>([]);
  const syncedKeysRef = useRef<Set<string>>(new Set());

  const ensureCommunityEnrollment = useCallback(
    async (
      uid: string,
      key: string,
      nome: string,
      semestreId: string,
      catalogoId?: string
    ) => {
      if (!TURMA_ATIVA) return;
      const comRef = doc(db, 'disciplinas_comunidade', key);
      const insRef = doc(db, 'disciplinas_comunidade', key, 'inscritos', uid);
      try {
        await runTransaction(db, async (tx) => {
          const [comSnap, insSnap] = await Promise.all([tx.get(comRef), tx.get(insRef)]);
          if (insSnap.exists()) return;

          tx.set(insRef, {
            userId: uid,
            disciplinaKey: key,
            semestreId: semestreId.slice(0, 32),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          if (!comSnap.exists()) {
            tx.set(comRef, {
              key,
              semestreId: semestreId.slice(0, 32),
              nome: nome.trim().slice(0, 160),
              ...(catalogoId ? { catalogoId: catalogoId.slice(0, 128) } : {}),
              inscritosCount: 1,
              updatedAt: serverTimestamp(),
            });
          } else {
            const current = Number(comSnap.data()?.inscritosCount) || 0;
            tx.update(comRef, {
              inscritosCount: current + 1,
              updatedAt: serverTimestamp(),
            });
          }
        });
      } catch (error) {
        console.warn('Community enroll sync warning:', error);
      }
    },
    []
  );

  const leaveCommunityEnrollment = useCallback(
    async (uid: string, key: string, remainingMaterias: UserMateria[]) => {
      if (!TURMA_ATIVA) return;
      if (remainingMaterias.some((m) => resolveDisciplinaKey(m) === key)) {
        return;
      }
      syncedKeysRef.current.delete(`${uid}:${key}`);
      const comRef = doc(db, 'disciplinas_comunidade', key);
      const insRef = doc(db, 'disciplinas_comunidade', key, 'inscritos', uid);
      try {
        await runTransaction(db, async (tx) => {
          const [comSnap, insSnap] = await Promise.all([tx.get(comRef), tx.get(insRef)]);
          if (!insSnap.exists()) return;
          tx.delete(insRef);
          if (comSnap.exists()) {
            const current = Number(comSnap.data()?.inscritosCount) || 1;
            tx.update(comRef, {
              inscritosCount: Math.max(0, current - 1),
              updatedAt: serverTimestamp(),
            });
          }
        });
      } catch (error) {
        console.warn('Community leave sync warning:', error);
      }
    },
    []
  );

  /** Contagem de inscritos no modo local. */
  const applyLocalEnrollment = useCallback(
    (
      change: {
        join?: Array<{ key: string; nome: string; catalogoId?: string }>;
        leave?: string[];
      },
      semestreId: string
    ) => {
      if (!TURMA_ATIVA) return;
      const next = { ...comunidadeMap };
      for (const key of change.leave || []) {
        if (!next[key]) continue;
        next[key] = { ...next[key], inscritosCount: Math.max(0, next[key].inscritosCount - 1) };
      }
      for (const item of change.join || []) {
        next[item.key] = {
          key: item.key,
          semestreId,
          nome: item.nome,
          ...(item.catalogoId ? { catalogoId: item.catalogoId } : {}),
          inscritosCount: (next[item.key]?.inscritosCount || 0) + 1,
        };
      }
      setComunidadeMap(next);
      patchLocalState({ comunidadeMap: next });
    },
    [comunidadeMap]
  );

  /** Registra ou retira o voto de "sem aula" do usuário no consenso da turma. */
  const syncSemAulaConsensusVote = useCallback(
    async (
      materia: UserMateria | undefined,
      data: string,
      active: boolean,
      semestrePadrao: string
    ) => {
      if (!TURMA_ATIVA || !materia) return;
      const disciplinaKey = resolveDisciplinaKey(materia);
      const consensoId = buildSemAulaConsensoId(
        materia.semestreId || semestrePadrao,
        disciplinaKey,
        data
      );
      const autorNome = sanitizeAuthorDisplayName(
        userProfile?.displayName,
        firebaseUser?.email
      );

      if (!firebaseUser) {
        setSemAulaConsensoMap((prev) => {
          const cur = prev[consensoId];
          const nextMap = { ...prev };
          if (active) {
            if (cur?.votedByMe) return prev;
            nextMap[consensoId] = {
              id: consensoId,
              disciplinaKey,
              disciplinaNome: materia.nome.slice(0, 160),
              semestreId: (materia.semestreId || semestrePadrao).slice(0, 32),
              data,
              votosCount: (cur?.votosCount || 0) + 1,
              ultimoAutorNome: autorNome,
              votedByMe: true,
            };
          } else {
            if (!cur || !cur.votedByMe) return prev;
            nextMap[consensoId] = {
              ...cur,
              votosCount: Math.max(0, cur.votosCount - 1),
              votedByMe: false,
            };
          }
          patchLocalState({ semAulaConsensoMap: nextMap });
          return nextMap;
        });
        return;
      }

      const consensoRef = doc(db, 'sem_aula_consenso', consensoId);
      const votoRef = doc(db, 'sem_aula_consenso', consensoId, 'votos', firebaseUser.uid);
      try {
        await runTransaction(db, async (tx) => {
          const [conSnap, votoSnap] = await Promise.all([tx.get(consensoRef), tx.get(votoRef)]);
          if (active) {
            if (votoSnap.exists()) return;
            tx.set(votoRef, {
              userId: firebaseUser.uid,
              consensoId,
              disciplinaKey,
              data,
              autorNome,
              createdAt: serverTimestamp(),
            });
            if (!conSnap.exists()) {
              tx.set(consensoRef, {
                id: consensoId,
                disciplinaKey,
                disciplinaNome: materia.nome.slice(0, 160),
                semestreId: (materia.semestreId || semestrePadrao).slice(0, 32),
                data,
                votosCount: 1,
                ultimoAutorNome: autorNome,
                updatedAt: serverTimestamp(),
              });
            } else {
              const curCount = Number(conSnap.data()?.votosCount) || 0;
              tx.update(consensoRef, {
                votosCount: curCount + 1,
                ultimoAutorNome: autorNome,
                updatedAt: serverTimestamp(),
              });
            }
          } else {
            if (!votoSnap.exists() || !conSnap.exists()) return;
            tx.delete(votoRef);
            const curCount = Number(conSnap.data()?.votosCount) || 1;
            tx.update(consensoRef, {
              votosCount: Math.max(0, curCount - 1),
              ultimoAutorNome: String(conSnap.data()?.ultimoAutorNome || ''),
              updatedAt: serverTimestamp(),
            });
          }
        });
      } catch (error) {
        console.warn('Sem aula consensus sync warning:', error);
      }
    },
    [firebaseUser, userProfile?.displayName]
  );

  /** Atualiza o nome do usuário nos avisos que ele já publicou. */
  const renameMyAvisos = useCallback(
    async (displayName: string) => {
      if (!TURMA_ATIVA) return;
      if (!firebaseUser) {
        const next = rawAvisos.map((a) =>
          a.autorUid === 'local_preview' ? { ...a, autorNome: displayName } : a
        );
        setRawAvisos(next);
        patchLocalState({ avisosColetivos: next });
        return;
      }
      const mine = rawAvisos.filter(
        (a) => a.autorUid === firebaseUser.uid && a.autorNome !== displayName
      );
      if (mine.length === 0) return;
      try {
        const batch = writeBatch(db);
        for (const av of mine.slice(0, 100)) {
          batch.update(doc(db, 'avisos_coletivos', av.id), {
            autorNome: displayName,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, 'avisos_coletivos');
      }
    },
    [firebaseUser, rawAvisos]
  );

  const hydrateComunidade = useCallback((snapshot: LocalStateSnapshot) => {
    if (!TURMA_ATIVA) return;
    setComunidadeMap(snapshot.comunidadeMap || {});
    setSemAulaConsensoMap(snapshot.semAulaConsensoMap || {});
    setRawAvisos(snapshot.avisosColetivos || []);
    setConfirmedAvisoIds(snapshot.confirmedAvisoIds || []);
  }, []);

  return {
    comunidadeMap,
    setComunidadeMap,
    semAulaConsensoMap,
    setSemAulaConsensoMap,
    rawAvisos,
    setRawAvisos,
    confirmedAvisoIds,
    setConfirmedAvisoIds,
    syncedKeysRef,
    ensureCommunityEnrollment,
    leaveCommunityEnrollment,
    applyLocalEnrollment,
    syncSemAulaConsensusVote,
    renameMyAvisos,
    hydrateComunidade,
  };
}

export type ComunidadeStore = ReturnType<typeof useComunidadeStore>;
