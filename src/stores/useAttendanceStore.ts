import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, updateDoc, writeBatch } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { gravar } from '../lib/gravacao';
import { DiaSemana, FaltaTipo, UserFalta, UserMateria } from '../types/domain';
import { buildFaltaId, planFaltaRecord, RecordFaltaParams } from '../utils/faltaRecord';
import { createSingleFlight } from '../utils/singleFlight';
import { patchLocalState } from './localState';
import { ComunidadeStore } from './useComunidadeStore';
import { SessionStore } from './useSessionStore';
import { subscribeUserCollection } from './userCollection';

/** Faltas ocorridas, programadas e dias sem aula. */
export function useAttendanceStore(
  { authReady, firebaseUser, uid }: SessionStore,
  { syncSemAulaConsensusVote }: ComunidadeStore,
  materias: UserMateria[],
  semestreId: string
) {
  const [faltas, setFaltas] = useState<UserFalta[]>([]);
  const [once] = useState(() => createSingleFlight());
  // Lista mais recente, para que toques seguidos não partam de um estado antigo.
  const faltasRef = useRef(faltas);
  faltasRef.current = faltas;

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    return subscribeUserCollection<UserFalta>(firebaseUser.uid, 'faltas', setFaltas);
  }, [authReady, firebaseUser]);

  const commitLocal = useCallback((next: UserFalta[]) => {
    faltasRef.current = next;
    setFaltas(next);
    patchLocalState({ faltas: next });
  }, []);

  const vote = useCallback(
    (materiaId: string, data: string, active: boolean) => {
      const materia = materias.find((m) => m.id === materiaId);
      void syncSemAulaConsensusVote(materia, data, active, semestreId);
    },
    [materias, semestreId, syncSemAulaConsensusVote]
  );

  const recordFalta = useCallback(
    (params: RecordFaltaParams): Promise<void> => {
      const plan = planFaltaRecord(faltasRef.current, params, uid);
      const { falta } = plan;

      return once(falta.id, async () => {
        if (!firebaseUser) {
          commitLocal(plan.next);
        } else {
          const faltasCol = `users/${firebaseUser.uid}/faltas`;
          try {
            const batch = writeBatch(db);
            for (const id of plan.removeIds) batch.delete(doc(db, faltasCol, id));
            if (plan.isUpdate) {
              batch.update(doc(db, faltasCol, falta.id), {
                tipo: falta.tipo,
                horas: falta.horas,
                horasAbatidas: falta.horasAbatidas,
                tipoFalta: falta.tipoFalta,
                ...(falta.observacao ? { observacao: falta.observacao } : {}),
                updatedAt: serverTimestamp(),
              });
            } else {
              batch.set(doc(db, faltasCol, falta.id), {
                ...falta,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await gravar(batch.commit());
          } catch (error) {
            handleFirestoreError(
              error,
              plan.isUpdate ? OperationType.UPDATE : OperationType.CREATE,
              `${faltasCol}/${falta.id}`
            );
          }
        }
        if (plan.semAulaVote !== null) vote(params.materiaId, params.data, plan.semAulaVote);
      });
    },
    [commitLocal, firebaseUser, once, uid, vote]
  );

  const updateFaltaTipo = useCallback(
    async (faltaId: string, tipo: FaltaTipo) => {
      const existing = faltasRef.current.find((f) => f.id === faltaId);
      if (!firebaseUser) {
        commitLocal(faltasRef.current.map((f) => (f.id === faltaId ? { ...f, tipo } : f)));
      } else {
        const path = `users/${firebaseUser.uid}/faltas/${faltaId}`;
        try {
          await gravar(updateDoc(doc(db, path), { tipo, updatedAt: serverTimestamp() }));
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      }
      const willBeSemAula = tipo === 'sem_aula';
      if (existing && (existing.tipo === 'sem_aula') !== willBeSemAula) {
        vote(existing.materiaId, existing.data, willBeSemAula);
      }
    },
    [commitLocal, firebaseUser, vote]
  );

  const deleteFalta = useCallback(
    async (faltaId: string) => {
      const existing = faltasRef.current.find((f) => f.id === faltaId);
      if (!firebaseUser) {
        commitLocal(faltasRef.current.filter((f) => f.id !== faltaId));
      } else {
        const path = `users/${firebaseUser.uid}/faltas/${faltaId}`;
        try {
          await gravar(deleteDoc(doc(db, path)));
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, path);
        }
      }
      if (existing?.tipo === 'sem_aula') vote(existing.materiaId, existing.data, false);
    },
    [commitLocal, firebaseUser, vote]
  );

  const bulkProgramFaltas = useCallback(
    (
      entries: Array<{ materiaId: string; data: string; diaSemana: DiaSemana; horas: number }>
    ): Promise<number> =>
      once('bulk', async () => {
        const current = faltasRef.current;
        const taken = new Set(current.map((f) => `${f.materiaId}__${f.data}`));
        const toCreate: UserFalta[] = entries
          .filter((e) => !taken.has(`${e.materiaId}__${e.data}`))
          .map((e) => ({
            id: buildFaltaId(e.materiaId, e.data),
            userId: uid,
            materiaId: e.materiaId,
            data: e.data,
            diaSemana: e.diaSemana,
            horas: Math.max(0.5, Math.min(24, e.horas)),
            tipo: 'programada',
            observacao: 'Agendada via Simulador',
          }));
        if (toCreate.length === 0) return 0;

        if (!firebaseUser) {
          commitLocal([...current, ...toCreate]);
          return toCreate.length;
        }

        const faltasCol = `users/${firebaseUser.uid}/faltas`;
        try {
          const batch = writeBatch(db);
          for (const item of toCreate) {
            batch.set(doc(db, faltasCol, item.id), {
              ...item,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await gravar(batch.commit());
          return toCreate.length;
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, faltasCol);
        }
      }),
    [commitLocal, firebaseUser, once, uid]
  );

  return { faltas, setFaltas, recordFalta, updateFaltaTipo, deleteFalta, bulkProgramFaltas };
}
