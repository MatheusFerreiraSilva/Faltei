import { useCallback, useEffect, useMemo } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { TURMA_ATIVA } from '../config';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  AvisoColetivo,
  AvisoColetivoTipo,
  DisciplinaComunidade,
  SemAulaConsenso,
  UserMateria,
} from '../types/domain';
import {
  filterAvisosForMaterias,
  resolveDisciplinaKey,
  sanitizeAuthorDisplayName,
} from '../utils/disciplinaKey';
import { patchLocalState } from './localState';
import { generateDocId } from './materiaFactory';
import { ComunidadeStore } from './useComunidadeStore';
import { SessionStore } from './useSessionStore';

/** Liga a grade do usuário aos dados coletivos: inscrição, ouvintes e avisos. */
export function useTurma(
  { authReady, firebaseUser, isAdmin, userProfile }: SessionStore,
  comunidade: ComunidadeStore,
  materias: UserMateria[],
  semestreId: string
) {
  const {
    rawAvisos,
    confirmedAvisoIds,
    syncedKeysRef,
    setComunidadeMap,
    setSemAulaConsensoMap,
    setRawAvisos,
    setConfirmedAvisoIds,
    ensureCommunityEnrollment,
    syncSemAulaConsensusVote,
  } = comunidade;

  // Sync enrollments & listen to collective discipline counts + announcements when authenticated
  const enrolledKeys = useMemo(() => {
    const map = new Map<string, { key: string; nome: string; semestreId: string; catalogoId?: string }>();
    for (const m of materias) {
      const key = resolveDisciplinaKey(m);
      if (!map.has(key)) {
        map.set(key, {
          key,
          nome: m.nome,
          semestreId: m.semestreId || semestreId,
          catalogoId: m.catalogoId,
        });
      }
    }
    return Array.from(map.values());
  }, [materias, semestreId]);

  useEffect(() => {
    if (!TURMA_ATIVA || !authReady || !firebaseUser || enrolledKeys.length === 0) return;

    // Ensure every enrolled discipline (including manual slugified ones) is synced once per session
    for (const item of enrolledKeys) {
      const marker = `${firebaseUser.uid}:${item.key}`;
      if (!syncedKeysRef.current.has(marker)) {
        syncedKeysRef.current.add(marker);
        void ensureCommunityEnrollment(
          firebaseUser.uid,
          item.key,
          item.nome,
          item.semestreId,
          item.catalogoId
        );
      }
    }

    // Listen to each disciplinaKey community doc (single-doc get listener; no list scraping)
    const unsubs: Array<() => void> = [];
    for (const item of enrolledKeys) {
      const path = `disciplinas_comunidade/${item.key}`;
      const unsub = onSnapshot(
        doc(db, 'disciplinas_comunidade', item.key),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as DisciplinaComunidade;
            setComunidadeMap((prev) => ({ ...prev, [item.key]: data }));
          }
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, path);
        }
      );
      unsubs.push(unsub);
    }

    // Listen to collective announcements & sem_aula consensus for enrolled disciplinaKeys
    const keysList = enrolledKeys.map((k) => k.key);
    const chunkResults = new Map<number, AvisoColetivo[]>();
    const consensoChunkResults = new Map<number, Record<string, SemAulaConsenso>>();
    for (let i = 0; i < keysList.length; i += 30) {
      const chunkIdx = i;
      const chunk = keysList.slice(i, i + 30);
      const qAvisos = query(
        collection(db, 'avisos_coletivos'),
        where('semestreId', '==', semestreId),
        where('disciplinaKey', 'in', chunk)
      );
      const unsubAviso = onSnapshot(
        qAvisos,
        (snap) => {
          chunkResults.set(
            chunkIdx,
            snap.docs.map((d) => d.data() as AvisoColetivo)
          );
          const merged: AvisoColetivo[] = [];
          chunkResults.forEach((arr) => merged.push(...arr));
          setRawAvisos(merged);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'avisos_coletivos');
        }
      );
      unsubs.push(unsubAviso);

      const qConsenso = query(
        collection(db, 'sem_aula_consenso'),
        where('semestreId', '==', semestreId),
        where('disciplinaKey', 'in', chunk)
      );
      const unsubConsenso = onSnapshot(
        qConsenso,
        (snap) => {
          const mapChunk: Record<string, SemAulaConsenso> = {};
          for (const d of snap.docs) {
            const c = d.data() as SemAulaConsenso;
            mapChunk[c.id] = c;
          }
          consensoChunkResults.set(chunkIdx, mapChunk);
          const mergedConsenso: Record<string, SemAulaConsenso> = {};
          consensoChunkResults.forEach((m) => Object.assign(mergedConsenso, m));
          setSemAulaConsensoMap(mergedConsenso);
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'sem_aula_consenso');
        }
      );
      unsubs.push(unsubConsenso);
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [
    authReady,
    enrolledKeys,
    ensureCommunityEnrollment,
    firebaseUser,
    semestreId,
    setComunidadeMap,
    setRawAvisos,
    setSemAulaConsensoMap,
    syncedKeysRef,
  ]);

  const avisosColetivos = useMemo(() => {
    const filtered = filterAvisosForMaterias(rawAvisos, materias);
    const confSet = new Set(confirmedAvisoIds);
    return filtered.map((a) => ({
      ...a,
      confirmadoPorMim: confSet.has(a.id) || a.autorUid === (firebaseUser?.uid || 'local_preview'),
    }));
  }, [confirmedAvisoIds, firebaseUser?.uid, materias, rawAvisos]);

  const publishAvisoColetivo = useCallback(
    async (params: {
      materia: UserMateria;
      data: string;
      tipo: AvisoColetivoTipo;
      mensagem: string;
    }) => {
      if (!TURMA_ATIVA) return;
      const disciplinaKey = resolveDisciplinaKey(params.materia);
      const id = generateDocId('avs');
      const msg = params.mensagem.trim().slice(0, 240);
      if (msg.length < 2) return;

      const autorNome = sanitizeAuthorDisplayName(
        userProfile?.displayName || firebaseUser?.displayName,
        firebaseUser?.email
      );

      const payload: AvisoColetivo = {
        id,
        disciplinaKey,
        disciplinaNome: params.materia.nome.slice(0, 160),
        semestreId: semestreId.slice(0, 32),
        data: params.data,
        tipo: params.tipo,
        mensagem: msg,
        autorUid: firebaseUser?.uid || 'local_preview',
        autorNome,
        isOficial: isAdmin,
        confirmacoes: 1,
      };

      if (!firebaseUser) {
        const nextAvisos = [payload, ...rawAvisos];
        const nextConfirmed = [...confirmedAvisoIds, id];
        setRawAvisos(nextAvisos);
        setConfirmedAvisoIds(nextConfirmed);
        patchLocalState({ avisosColetivos: nextAvisos, confirmedAvisoIds: nextConfirmed });
        if (params.tipo === 'sem_aula') {
          void syncSemAulaConsensusVote(params.materia, params.data, true, semestreId);
        }
        return;
      }

      const path = `avisos_coletivos/${id}`;
      try {
        await ensureCommunityEnrollment(
          firebaseUser.uid,
          disciplinaKey,
          params.materia.nome,
          semestreId,
          params.materia.catalogoId
        );
        await setDoc(doc(db, 'avisos_coletivos', id), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        if (params.tipo === 'sem_aula') {
          void syncSemAulaConsensusVote(params.materia, params.data, true, semestreId);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [confirmedAvisoIds, ensureCommunityEnrollment, firebaseUser, isAdmin, rawAvisos, semestreId, setConfirmedAvisoIds, setRawAvisos, syncSemAulaConsensusVote, userProfile?.displayName]
  );

  const confirmAvisoColetivo = useCallback(
    async (avisoId: string) => {
      if (!firebaseUser) {
        if (confirmedAvisoIds.includes(avisoId)) return;
        const nextAvisos = rawAvisos.map((a) =>
          a.id === avisoId ? { ...a, confirmacoes: a.confirmacoes + 1 } : a
        );
        const nextConfirmed = [...confirmedAvisoIds, avisoId];
        setRawAvisos(nextAvisos);
        setConfirmedAvisoIds(nextConfirmed);
        patchLocalState({ avisosColetivos: nextAvisos, confirmedAvisoIds: nextConfirmed });
        return;
      }

      const avisoRef = doc(db, 'avisos_coletivos', avisoId);
      const confRef = doc(db, 'avisos_coletivos', avisoId, 'confirmacoes', firebaseUser.uid);
      try {
        await runTransaction(db, async (tx) => {
          const [avisoSnap, confSnap] = await Promise.all([tx.get(avisoRef), tx.get(confRef)]);
          if (!avisoSnap.exists() || confSnap.exists()) return;
          tx.set(confRef, {
            userId: firebaseUser.uid,
            avisoId,
            createdAt: serverTimestamp(),
          });
          const cur = Number(avisoSnap.data()?.confirmacoes) || 1;
          tx.update(avisoRef, {
            confirmacoes: cur + 1,
            updatedAt: serverTimestamp(),
          });
        });
        setConfirmedAvisoIds((prev) => (prev.includes(avisoId) ? prev : [...prev, avisoId]));
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `avisos_coletivos/${avisoId}`);
      }
    },
    [confirmedAvisoIds, firebaseUser, rawAvisos, setConfirmedAvisoIds, setRawAvisos]
  );

  const deleteAvisoColetivo = useCallback(
    async (avisoId: string) => {
      if (!firebaseUser) {
        const nextAvisos = rawAvisos.filter((a) => a.id !== avisoId);
        setRawAvisos(nextAvisos);
        patchLocalState({ avisosColetivos: nextAvisos });
        return;
      }

      const path = `avisos_coletivos/${avisoId}`;
      try {
        await deleteDoc(doc(db, 'avisos_coletivos', avisoId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [firebaseUser, rawAvisos, setRawAvisos]
  );

  return { avisosColetivos, publishAvisoColetivo, confirmAvisoColetivo, deleteAvisoColetivo };
}
