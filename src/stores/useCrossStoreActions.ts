import { useCallback, useEffect, useState } from 'react';
import { handleFirestoreError, OperationType } from '../lib/erros';
import { db, doc, serverTimestamp, writeBatch } from '../lib/nuvem';
import { gravar } from '../lib/gravacao';
import { DisciplinaComunidade, UserEvento, UserFalta, UserMateria } from '../types/domain';
import { parseAndValidateBackupJson } from '../utils/backup';
import { lerPlano } from '../utils/planejar';
import { resolveDisciplinaKey } from '../utils/disciplinaKey';
import { patchLocalState, readLocalState, writeLocalState } from './localState';
import { generateDocId, sanitizeHorariosList } from './materiaFactory';
import { useAgendaStore } from './useAgendaStore';
import { useAttendanceStore } from './useAttendanceStore';
import { PlanoStore } from './usePlanoStore';
import { ComunidadeStore } from './useComunidadeStore';
import { GradeStore } from './useGradeStore';
import { SessionStore } from './useSessionStore';

interface Stores {
  session: SessionStore;
  comunidade: ComunidadeStore;
  grade: GradeStore;
  attendance: ReturnType<typeof useAttendanceStore>;
  agenda: ReturnType<typeof useAgendaStore>;
  planos: PlanoStore;
  updateUserPreferences: (
    updates: Parameters<SessionStore['updateUserPreferences']>[0]
  ) => Promise<void>;
}

/** Ações que mexem em mais de uma store: excluir matéria, restaurar backup e migrar o modo local. */
export function useCrossStoreActions({
  session,
  comunidade,
  grade,
  attendance,
  agenda,
  planos,
  updateUserPreferences,
}: Stores) {
  const { firebaseUser } = session;
  const { salvarPlano } = planos;
  const temPlano = planos.plano !== null;
  const [hasLocalPreviewToMigrate, setHasLocalPreviewToMigrate] = useState(false);

  useEffect(() => {
    if (!firebaseUser) {
      setHasLocalPreviewToMigrate(false);
      return;
    }
    // Check if there are unsynced local preview items eligible for optional cloud migration
    const localSnapshot = readLocalState();
    const hasCustomLocal = Boolean(
      localSnapshot &&
        localSnapshot.migratedToCloudUid !== firebaseUser.uid &&
        (localSnapshot.materias?.length > 0 ||
          (localSnapshot.faltas?.length || 0) > 0 ||
          (localSnapshot.eventos?.length || 0) > 0 ||
          localSnapshot.planejamento)
    );
    setHasLocalPreviewToMigrate(hasCustomLocal);
  }, [firebaseUser]);

  const deleteMateria = useCallback(
    async (materiaId: string) => {
      const targetMat = grade.materias.find((m) => m.id === materiaId);
      const targetKey = targetMat ? resolveDisciplinaKey(targetMat) : null;
      const remainingMats = grade.materias.filter((m) => m.id !== materiaId);

      if (!firebaseUser) {
        const nextFaltas = attendance.faltas.filter((f) => f.materiaId !== materiaId);
        const nextEventos = agenda.eventos.filter((e) => e.materiaId !== materiaId);
        grade.setMaterias(remainingMats);
        attendance.setFaltas(nextFaltas);
        agenda.setEventos(nextEventos);
        patchLocalState({ materias: remainingMats, faltas: nextFaltas, eventos: nextEventos });
        if (targetKey && !remainingMats.some((m) => resolveDisciplinaKey(m) === targetKey)) {
          comunidade.applyLocalEnrollment({ leave: [targetKey] }, grade.semestreConfig.id);
        }
        return;
      }

      const path = `users/${firebaseUser.uid}/materias/${materiaId}`;
      try {
        const related = attendance.faltas.filter((f) => f.materiaId === materiaId);
        const relatedEventos = agenda.eventos.filter((e) => e.materiaId === materiaId);
        const batch = writeBatch(db);
        for (const f of related) {
          batch.delete(doc(db, 'users', firebaseUser.uid, 'faltas', f.id));
        }
        for (const ev of relatedEventos) {
          batch.delete(doc(db, 'users', firebaseUser.uid, 'eventos', ev.id));
        }
        batch.delete(doc(db, 'users', firebaseUser.uid, 'materias', materiaId));
        await gravar(batch.commit());
        grade.guardarRegras({ [materiaId]: undefined });
        if (targetKey) {
          await comunidade.leaveCommunityEnrollment(firebaseUser.uid, targetKey, remainingMats);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [agenda, attendance, comunidade, firebaseUser, grade]
  );

  const importPreviewDataToCloud = useCallback(async () => {
    if (!firebaseUser) return { importedMaterias: 0, importedFaltas: 0, importedEventos: 0 };
    const stored = readLocalState();
    if (!stored) return { importedMaterias: 0, importedFaltas: 0, importedEventos: 0 };

    const existingByCatOrName = new Map<string, string>();
    for (const m of grade.materias) {
      if (m.catalogoId) existingByCatOrName.set(`${m.semestreId}:cat:${m.catalogoId}`, m.id);
      existingByCatOrName.set(`${m.semestreId}:key:${resolveDisciplinaKey(m)}`, m.id);
    }

    const oldToNewMateriaId = new Map<string, string>();
    const newMaterias: UserMateria[] = [];

    for (const m of stored.materias || []) {
      const existingId =
        (m.catalogoId ? existingByCatOrName.get(`${m.semestreId}:cat:${m.catalogoId}`) : undefined) ||
        existingByCatOrName.get(`${m.semestreId}:key:${resolveDisciplinaKey(m)}`);
      if (existingId) {
        oldToNewMateriaId.set(m.id, existingId);
      } else {
        const nextId = generateDocId('mat');
        oldToNewMateriaId.set(m.id, nextId);
        const { createdAt: _cm, updatedAt: _um, ...cleanM } = m;
        newMaterias.push({
          ...cleanM,
          id: nextId,
          userId: firebaseUser.uid,
          disciplinaKey: resolveDisciplinaKey(m),
          horarios: sanitizeHorariosList(m.horarios || []),
        });
      }
    }

    // O bloco entra na chave para não perder o segundo turno do mesmo dia.
    const chaveFalta = (materiaId: string, f: UserFalta) =>
      `${materiaId}__${f.data}__${f.blocoId || ''}`;
    const existingFaltaKeys = new Set(attendance.faltas.map((f) => chaveFalta(f.materiaId, f)));
    const newFaltas: UserFalta[] = [];
    for (const f of stored.faltas || []) {
      const mappedMatId = oldToNewMateriaId.get(f.materiaId);
      if (!mappedMatId) continue;
      if (existingFaltaKeys.has(chaveFalta(mappedMatId, f))) continue;
      existingFaltaKeys.add(chaveFalta(mappedMatId, f));
      const { createdAt: _cf, updatedAt: _uf, ...cleanF } = f;
      newFaltas.push({
        ...cleanF,
        id: generateDocId('flt'),
        userId: firebaseUser.uid,
        materiaId: mappedMatId,
      });
    }

    const existingEventoKeys = new Set(agenda.eventos.map((e) => `${e.data}__${e.tipo}__${e.titulo}`));
    const newEventos: UserEvento[] = [];
    for (const ev of stored.eventos || []) {
      if (existingEventoKeys.has(`${ev.data}__${ev.tipo}__${ev.titulo}`)) continue;
      const mappedMatId = ev.materiaId ? oldToNewMateriaId.get(ev.materiaId) : undefined;
      const { materiaId: _staleMatId, createdAt: _ce, updatedAt: _ue, ...cleanEv } = ev;
      newEventos.push({
        ...cleanEv,
        id: generateDocId('evt'),
        userId: firebaseUser.uid,
        ...(mappedMatId ? { materiaId: mappedMatId } : {}),
      });
    }

    try {
      await grade.gravarComReserva(newMaterias, async (lista) => {
        const batch = writeBatch(db);
        for (const m of lista) {
          batch.set(doc(db, 'users', firebaseUser.uid, 'materias', m.id), {
            ...m,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const f of newFaltas) {
          batch.set(doc(db, 'users', firebaseUser.uid, 'faltas', f.id), {
            ...f,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const ev of newEventos) {
          batch.set(doc(db, 'users', firebaseUser.uid, 'eventos', ev.id), {
            ...ev,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      });

      for (const m of newMaterias) {
        const key = resolveDisciplinaKey(m);
        comunidade.syncedKeysRef.current.add(`${firebaseUser.uid}:${key}`);
        void comunidade.ensureCommunityEnrollment(
          firebaseUser.uid,
          key,
          m.nome,
          m.semestreId,
          m.catalogoId
        );
      }

      const planoLocal = lerPlano(stored.planejamento);
      if (planoLocal && !temPlano) salvarPlano(planoLocal);

      writeLocalState({ ...stored, migratedToCloudUid: firebaseUser.uid });
      setHasLocalPreviewToMigrate(false);
      return {
        importedMaterias: newMaterias.length,
        importedFaltas: newFaltas.length,
        importedEventos: newEventos.length,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${firebaseUser.uid}`);
    }
  }, [agenda.eventos, attendance.faltas, comunidade, firebaseUser, grade, salvarPlano, temPlano]);

  const dismissLocalMigrationBanner = useCallback(() => {
    if (!firebaseUser) return;
    const stored = readLocalState();
    if (stored) {
      writeLocalState({ ...stored, migratedToCloudUid: firebaseUser.uid });
    }
    setHasLocalPreviewToMigrate(false);
  }, [firebaseUser]);

  const importBackupJson = useCallback(
    async (rawText: string) => {
      const uid = firebaseUser?.uid || 'local_preview';
      const restored = parseAndValidateBackupJson(rawText, {
        targetUserId: uid,
        defaultSemestreId: grade.semestreConfig.id,
      });

      if (!firebaseUser) {
        const known = comunidade.comunidadeMap;
        const nextCom: Record<string, DisciplinaComunidade> = { ...known };
        for (const m of restored.materias) {
          const key = resolveDisciplinaKey(m);
          if (!nextCom[key]) {
            nextCom[key] = {
              key,
              semestreId: m.semestreId,
              nome: m.nome,
              ...(m.catalogoId ? { catalogoId: m.catalogoId } : {}),
              inscritosCount: 1,
            };
          }
        }
        grade.setMaterias(restored.materias);
        attendance.setFaltas(restored.faltas);
        agenda.setEventos(restored.eventos);
        comunidade.setComunidadeMap(nextCom);
        if (restored.profilePatch) {
          session.setUserProfile((prev) => ({
            uid: prev?.uid || 'local_preview',
            email: prev?.email || 'Preview local (sem e-mail)',
            displayName: restored.profilePatch?.displayName || prev?.displayName || 'Estudante',
            role: 'student',
            periodoAtual: restored.profilePatch?.periodoAtual || prev?.periodoAtual,
            percentualPadrao: restored.profilePatch?.percentualPadrao ?? prev?.percentualPadrao,
          }));
        }
        patchLocalState({
          materias: restored.materias,
          faltas: restored.faltas,
          eventos: restored.eventos,
          comunidadeMap: nextCom,
          ...restored.profilePatch,
        });
        if (restored.planejamento) salvarPlano(restored.planejamento);
        return {
          materias: restored.materias.length,
          faltas: restored.faltas.length,
          eventos: restored.eventos.length,
        };
      }

      if (!navigator.onLine) {
        throw new Error('Restaurar um backup precisa de internet. Conecte-se e tente de novo.');
      }
      const path = `users/${firebaseUser.uid}`;
      try {
        // Os documentos antigos só são apagados depois que os novos estão gravados: uma queda
        // no meio pode deixar itens repetidos, mas nunca apaga os dados do aluno.
        const deleteRefs = [
          ...attendance.faltas.map((f) => doc(db, 'users', firebaseUser.uid, 'faltas', f.id)),
          ...agenda.eventos.map((e) => doc(db, 'users', firebaseUser.uid, 'eventos', e.id)),
          ...grade.materias.map((m) => doc(db, 'users', firebaseUser.uid, 'materias', m.id)),
        ];
        // Grava matérias primeiro (para atender às regras Master Gate de faltas/eventos)
        for (let i = 0; i < restored.materias.length; i += 400) {
          await grade.gravarComReserva(restored.materias.slice(i, i + 400), async (lista) => {
            const batch = writeBatch(db);
            for (const m of lista) {
              batch.set(doc(db, 'users', firebaseUser.uid, 'materias', m.id), {
                ...m,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
            await batch.commit();
          });
        }

        const dependentWrites = [
          ...restored.faltas.map((f) => ({
            ref: doc(db, 'users', firebaseUser.uid, 'faltas', f.id),
            data: f,
          })),
          ...restored.eventos.map((ev) => ({
            ref: doc(db, 'users', firebaseUser.uid, 'eventos', ev.id),
            data: ev,
          })),
        ];
        for (let i = 0; i < dependentWrites.length; i += 400) {
          const batch = writeBatch(db);
          for (const item of dependentWrites.slice(i, i + 400)) {
            batch.set(item.ref, {
              ...item.data,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        }

        for (let i = 0; i < deleteRefs.length; i += 400) {
          const batch = writeBatch(db);
          for (const ref of deleteRefs.slice(i, i + 400)) {
            batch.delete(ref);
          }
          await batch.commit();
        }
        grade.guardarRegras(Object.fromEntries(grade.materias.map((m) => [m.id, undefined])));

        if (restored.profilePatch) {
          await updateUserPreferences(restored.profilePatch);
        }

        if (restored.planejamento) salvarPlano(restored.planejamento);

        for (const m of restored.materias) {
          const key = resolveDisciplinaKey(m);
          comunidade.syncedKeysRef.current.add(`${firebaseUser.uid}:${key}`);
          void comunidade.ensureCommunityEnrollment(
            firebaseUser.uid,
            key,
            m.nome,
            m.semestreId,
            m.catalogoId
          );
        }

        return {
          materias: restored.materias.length,
          faltas: restored.faltas.length,
          eventos: restored.eventos.length,
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [agenda, attendance, comunidade, firebaseUser, grade, salvarPlano, session, updateUserPreferences]
  );

  return {
    deleteMateria,
    hasLocalPreviewToMigrate,
    importPreviewDataToCloud,
    dismissLocalMigrationBanner,
    importBackupJson,
  };
}
