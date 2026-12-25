import { useCallback, useEffect, useRef, useState } from 'react';
import { EMPTY_SNAPSHOT, loadPreviewSnapshot } from '../stores/previewSeed';
import { useAgendaStore } from '../stores/useAgendaStore';
import { useAttendanceStore } from '../stores/useAttendanceStore';
import { useComunidadeStore } from '../stores/useComunidadeStore';
import { useCrossStoreActions } from '../stores/useCrossStoreActions';
import { useGradeStore } from '../stores/useGradeStore';
import { useNotificationStore } from '../stores/useNotificationStore';
import { useSessionStore } from '../stores/useSessionStore';
import { useTurma } from '../stores/useTurma';
import { DEFAULT_NOTIFICATION_PREFS } from '../utils/notifications';
import { createSingleFlight } from '../utils/singleFlight';
import { useTodayStr } from './useTodayStr';

/** Compõe as stores do app em uma única interface para as telas. */
export function useFalteiStore() {
  const todayStr = useTodayStr();
  const session = useSessionStore();
  const comunidade = useComunidadeStore(session);
  const grade = useGradeStore(session, comunidade);
  const { materias, semestreConfig } = grade;
  const attendance = useAttendanceStore(session, comunidade, materias, semestreConfig.id);
  const agenda = useAgendaStore(session, semestreConfig.id);
  const turma = useTurma(session, comunidade, materias, semestreConfig.id);
  const notifications = useNotificationStore(session, {
    todayStr,
    semestreConfig,
    materias,
    faltas: attendance.faltas,
    eventos: agenda.eventos,
    avisosColetivos: turma.avisosColetivos,
    semAulaConsensoMap: comunidade.semAulaConsensoMap,
  });

  const { authReady, firebaseUser, previewMode, hydrateProfile } = session;
  const { hydrateGrade } = grade;
  const { setFaltas } = attendance;
  const { setEventos } = agenda;
  const { hydrateComunidade } = comunidade;
  const { setNotificationPrefs } = notifications;

  // Sem conta: carrega o modo local ou limpa tudo ao sair. Com conta, cada store ouve o Firestore.
  const todayRef = useRef(todayStr);
  todayRef.current = todayStr;
  useEffect(() => {
    if (!authReady || firebaseUser) return;
    const snapshot = previewMode ? loadPreviewSnapshot(todayRef.current) : EMPTY_SNAPSHOT;
    hydrateProfile(previewMode ? snapshot : null);
    hydrateGrade(snapshot);
    setFaltas(snapshot.faltas || []);
    setEventos(snapshot.eventos || []);
    hydrateComunidade(snapshot);
    if (previewMode) setNotificationPrefs(snapshot.notificationPrefs || DEFAULT_NOTIFICATION_PREFS);
  }, [
    authReady,
    firebaseUser,
    hydrateComunidade,
    hydrateGrade,
    hydrateProfile,
    previewMode,
    setEventos,
    setFaltas,
    setNotificationPrefs,
  ]);

  const { updateUserPreferences: saveProfile } = session;
  const { renameMyAvisos } = comunidade;
  const updateUserPreferences = useCallback(
    async (updates: Parameters<typeof saveProfile>[0]): Promise<void> => {
      const displayName = await saveProfile(updates);
      await renameMyAvisos(displayName);
    },
    [renameMyAvisos, saveProfile]
  );

  const cross = useCrossStoreActions({
    session,
    comunidade,
    grade,
    attendance,
    agenda,
    updateUserPreferences,
  });

  // Toque duplo: a segunda chamada igual recebe o resultado da primeira.
  const [once] = useState(() => createSingleFlight());
  const importPeriodo: typeof grade.importPeriodo = (periodo, ids) =>
    once(`periodo:${periodo}`, () => grade.importPeriodo(periodo, ids));
  const addMateria: typeof grade.addMateria = (input) =>
    once(`materia:${input.nome}`, () => grade.addMateria(input));
  const addEvento: typeof agenda.addEvento = (params) =>
    once(`evento:${params.data}:${params.tipo}:${params.titulo}`, () => agenda.addEvento(params));
  const publishAvisoColetivo: typeof turma.publishAvisoColetivo = (params) =>
    once(`aviso:${params.materia.id}:${params.data}:${params.mensagem}`, () =>
      turma.publishAvisoColetivo(params)
    );
  const confirmAvisoColetivo: typeof turma.confirmAvisoColetivo = (id) =>
    once(`confirmar:${id}`, () => turma.confirmAvisoColetivo(id));

  return {
    authReady,
    firebaseUser,
    userProfile: session.userProfile,
    isAdmin: session.isAdmin,
    previewMode,
    enterPreviewMode: session.enterPreviewMode,
    exitPreviewMode: session.exitPreviewMode,
    themeMode: session.themeMode,
    setThemeMode: session.setThemeMode,
    updateUserPreferences,
    todayStr,

    loadingData: grade.loadingData,
    semestreConfig,
    catalogo: grade.catalogo,
    materias,
    importPeriodo,
    addMateria,
    updateMateria: grade.updateMateria,
    updateSemestreConfig: grade.updateSemestreConfig,
    publishCatalogUpdate: grade.publishCatalogUpdate,
    applyDefaultPercentualAll: grade.applyDefaultPercentualAll,

    faltas: attendance.faltas,
    recordFalta: attendance.recordFalta,
    updateFaltaTipo: attendance.updateFaltaTipo,
    deleteFalta: attendance.deleteFalta,
    bulkProgramFaltas: attendance.bulkProgramFaltas,

    eventos: agenda.eventos,
    addEvento,
    deleteEvento: agenda.deleteEvento,

    comunidadeMap: comunidade.comunidadeMap,
    semAulaConsensoMap: comunidade.semAulaConsensoMap,
    avisosColetivos: turma.avisosColetivos,
    publishAvisoColetivo,
    confirmAvisoColetivo,
    deleteAvisoColetivo: turma.deleteAvisoColetivo,

    notificationPrefs: notifications.notificationPrefs,
    updateNotificationPrefs: notifications.updateNotificationPrefs,
    testCumpliceNotification: notifications.testCumpliceNotification,

    ...cross,
  };
}
