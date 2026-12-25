import { useCallback, useEffect, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { gravar } from '../lib/gravacao';
import { UserEvento, UserEventoTipo, UserMateria } from '../types/domain';
import { resolveDisciplinaKey, slugifyDisciplinaNome } from '../utils/disciplinaKey';
import { patchLocalState } from './localState';
import { generateDocId } from './materiaFactory';
import { SessionStore } from './useSessionStore';
import { subscribeUserCollection } from './userCollection';

/** Provas, trabalhos e demais compromissos pessoais. */
export function useAgendaStore({ authReady, firebaseUser }: SessionStore, semestreId: string) {
  const [eventos, setEventos] = useState<UserEvento[]>([]);

  useEffect(() => {
    if (!authReady || !firebaseUser) return;
    return subscribeUserCollection<UserEvento>(firebaseUser.uid, 'eventos', setEventos);
  }, [authReady, firebaseUser]);

  const addEvento = useCallback(
    async (params: {
      materia?: UserMateria;
      disciplinaNome?: string;
      data: string;
      tipo: UserEventoTipo;
      titulo: string;
      detalhes?: string;
      grupo?: string;
      horario?: string;
    }) => {
      const uid = firebaseUser?.uid || 'local_preview';
      const id = generateDocId('evt');
      const titulo = params.titulo.trim().slice(0, 160);
      if (titulo.length < 2) return;
      const disciplinaNome = (
        params.materia?.nome ||
        params.disciplinaNome ||
        'Disciplina'
      )
        .trim()
        .slice(0, 160);
      const disciplinaKey = params.materia
        ? resolveDisciplinaKey(params.materia)
        : slugifyDisciplinaNome(disciplinaNome);
      const detalhes = params.detalhes?.trim().slice(0, 240);
      const grupo = params.grupo?.trim().slice(0, 100);
      const horario = params.horario?.trim().slice(0, 16);

      const payload: UserEvento = {
        id,
        userId: uid,
        ...(params.materia ? { materiaId: params.materia.id } : {}),
        disciplinaKey,
        disciplinaNome,
        semestreId: semestreId.slice(0, 32),
        data: params.data,
        tipo: params.tipo,
        titulo,
        ...(detalhes ? { detalhes } : {}),
        ...(grupo ? { grupo } : {}),
        ...(horario ? { horario } : {}),
      };

      if (!firebaseUser) {
        const nextEventos = [...eventos, payload];
        setEventos(nextEventos);
        patchLocalState({ eventos: nextEventos });
        return payload;
      }

      const path = `users/${firebaseUser.uid}/eventos/${id}`;
      try {
        await gravar(
          setDoc(doc(db, 'users', firebaseUser.uid, 'eventos', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        return payload;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    },
    [eventos, firebaseUser, semestreId]
  );

  const deleteEvento = useCallback(
    async (eventoId: string) => {
      if (!firebaseUser) {
        const nextEventos = eventos.filter((e) => e.id !== eventoId);
        setEventos(nextEventos);
        patchLocalState({ eventos: nextEventos });
        return;
      }

      const path = `users/${firebaseUser.uid}/eventos/${eventoId}`;
      try {
        await gravar(deleteDoc(doc(db, 'users', firebaseUser.uid, 'eventos', eventoId)));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [eventos, firebaseUser]
  );

  return { eventos, setEventos, addEvento, deleteEvento };
}
