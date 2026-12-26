import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apagarCopia, lerCopia, salvarCopia } from '../stores/copiaLocal';
import { EMPTY_SNAPSHOT, loadPreviewSnapshot } from '../stores/previewSeed';
import { useAgendaStore } from '../stores/useAgendaStore';
import { useAvisoGeral } from '../stores/useAvisoGeral';
import { useAttendanceStore } from '../stores/useAttendanceStore';
import { useComunidadeStore } from '../stores/useComunidadeStore';
import { useCrossStoreActions } from '../stores/useCrossStoreActions';
import { useGradeStore } from '../stores/useGradeStore';
import { useRelatos } from '../stores/useRelatos';
import { usePlanoStore } from '../stores/usePlanoStore';
import { useNotificationStore } from '../stores/useNotificationStore';
import { useSessionStore } from '../stores/useSessionStore';
import { useTurma } from '../stores/useTurma';
import { DEFAULT_NOTIFICATION_PREFS } from '../utils/notifications';
import { lerPlano, planoVigente } from '../utils/planejar';
import { separarPorSemestre } from '../utils/semestre';
import { createSingleFlight } from '../utils/singleFlight';
import { useTodayStr } from './useTodayStr';

/** Compõe as stores do app em uma única interface para as telas. */
export function useFalteiStore() {
  const todayStr = useTodayStr();
  const session = useSessionStore();
  const comunidade = useComunidadeStore(session);
  const grade = useGradeStore(session, comunidade);
  const { semestreConfig } = grade;
  const planos = usePlanoStore(session);
  const recado = useAvisoGeral(session);
  const relatos = useRelatos(session, todayStr);
  const plano = useMemo(() => planoVigente(planos.plano, semestreConfig.id), [planos.plano, semestreConfig.id]);
  // As telas veem só o semestre vigente; os anteriores ficam guardados para consulta.
  const { atuais: materias, anteriores: materiasAnteriores } = useMemo(
    () => separarPorSemestre(grade.materias, semestreConfig.id),
    [grade.materias, semestreConfig.id]
  );
  const attendance = useAttendanceStore(session, comunidade, grade.materias, semestreConfig.id);
  const agenda = useAgendaStore(session, semestreConfig.id);
  const eventos = useMemo(
    () => separarPorSemestre(agenda.eventos, semestreConfig.id).atuais,
    [agenda.eventos, semestreConfig.id]
  );
  const faltas = useMemo(() => {
    const ids = new Set(materias.map((m) => m.id));
    return attendance.faltas.filter((f) => ids.has(f.materiaId));
  }, [attendance.faltas, materias]);
  const turma = useTurma(session, comunidade, materias, semestreConfig.id);
  const notifications = useNotificationStore(session, {
    todayStr,
    semestreConfig,
    materias,
    faltas,
    eventos,
    avisosColetivos: turma.avisosColetivos,
    semAulaConsensoMap: comunidade.semAulaConsensoMap,
  });

  const { authReady, firebaseUser, previewMode, hydrateProfile } = session;
  const { hydrateGrade } = grade;
  const { setFaltas } = attendance;
  const { setEventos } = agenda;
  const { hydrateComunidade } = comunidade;
  const { setNotificationPrefs } = notifications;
  const { hidratarPlano, mudarPlano: mudarPlanoDe } = planos;
  const mudarPlano = useCallback(
    (mudar: Parameters<typeof mudarPlanoDe>[1]) => mudarPlanoDe(semestreConfig.id, mudar),
    [mudarPlanoDe, semestreConfig.id]
  );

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
    hidratarPlano(lerPlano(snapshot.planejamento));
    hydrateComunidade(snapshot);
    if (previewMode) setNotificationPrefs(snapshot.notificationPrefs || DEFAULT_NOTIFICATION_PREFS);
  }, [
    authReady,
    firebaseUser,
    hidratarPlano,
    hydrateComunidade,
    hydrateGrade,
    hydrateProfile,
    previewMode,
    setEventos,
    setFaltas,
    setNotificationPrefs,
  ]);

  // Conta já usada neste aparelho: mostra a última situação enquanto o Firebase carrega.
  const [copia] = useState(() => (previewMode ? null : lerCopia()));
  const copiaVisivel = !authReady && Boolean(copia);
  useEffect(() => {
    if (!copia) return;
    hydrateProfile(copia);
    hydrateGrade(copia);
    setFaltas(copia.faltas);
    setEventos(copia.eventos || []);
    hidratarPlano(lerPlano(copia.planejamento));
  }, [copia, hidratarPlano, hydrateGrade, hydrateProfile, setEventos, setFaltas]);
  useEffect(() => {
    if (!copia || !firebaseUser || copia.uid === firebaseUser.uid) return;
    // Entrou outra conta: nada da anterior pode continuar na tela.
    apagarCopia();
    hydrateGrade(EMPTY_SNAPSHOT);
    setFaltas([]);
    setEventos([]);
    hidratarPlano(null);
  }, [copia, firebaseUser, hidratarPlano, hydrateGrade, setEventos, setFaltas]);

  const { userProfile } = session;
  useEffect(() => {
    if (!firebaseUser || grade.loadingData) return;
    const relogio = setTimeout(
      () =>
        salvarCopia({
          uid: firebaseUser.uid,
          materias: grade.materias,
          faltas: attendance.faltas,
          eventos: agenda.eventos,
          semestre: semestreConfig,
          planejamento: planos.plano ?? undefined,
          displayName: userProfile?.displayName,
          periodoAtual: userProfile?.periodoAtual,
          percentualPadrao: userProfile?.percentualPadrao,
        }),
      1500
    );
    return () => clearTimeout(relogio);
  }, [
    agenda.eventos,
    attendance.faltas,
    firebaseUser,
    grade.loadingData,
    grade.materias,
    planos.plano,
    semestreConfig,
    userProfile,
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
    planos,
    updateUserPreferences,
  });

  // Toque duplo: a segunda chamada igual recebe o resultado da primeira.
  const [once] = useState(() => createSingleFlight());
  const importarMaterias: typeof grade.importarMaterias = (ids) =>
    once(`materias:${ids.join()}`, () => grade.importarMaterias(ids));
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
    copiaVisivel,
    firebaseUser,
    barrada: session.barrada,
    aceitarTermos: session.aceitarTermos,
    conferirConfirmacao: session.conferirConfirmacao,
    userProfile: session.userProfile,
    // No computador de quem desenvolve, ?admin=1 mostra a tela com dados locais. Não vai para o app publicado.
    isAdmin: session.isAdmin || (import.meta.env.DEV && previewMode && location.search.includes('admin=1')),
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
    catalogoLido: grade.catalogoLido,
    materias,
    materiasAnteriores,
    /** Tudo o que o aluno tem, de todos os semestres: usado no backup e no histórico. */
    tudo: {
      materias: grade.materias,
      faltas: attendance.faltas,
      eventos: agenda.eventos,
      planejamento: planos.plano,
    },
    plano,
    estadoPlano: planos.estadoPlano,
    mudarPlano,
    importarMaterias,
    addMateria,
    updateMateria: grade.updateMateria,
    updateSemestreConfig: grade.updateSemestreConfig,
    publishCatalogUpdate: grade.publishCatalogUpdate,
    salvarDisciplina: grade.salvarDisciplina,
    tirarDisciplina: grade.tirarDisciplina,
    ...recado,
    ...relatos,
    applyDefaultPercentualAll: grade.applyDefaultPercentualAll,

    faltas,
    recordFalta: attendance.recordFalta,
    updateFaltaTipo: attendance.updateFaltaTipo,
    deleteFalta: attendance.deleteFalta,
    bulkProgramFaltas: attendance.bulkProgramFaltas,

    eventos,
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
