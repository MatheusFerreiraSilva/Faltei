import React, { useMemo, useState } from 'react';
import {
  AvisoColetivo,
  CatalogoDisciplina,
  DisciplinaComunidade,
  MateriaStats,
  NotificationPreferences,
  PeriodoId,
  SemAulaConsenso,
  SemestreConfig,
  UserEvento,
  UserFalta,
  UserMateria,
} from '../types/domain';
import { LEMBRETE_NOTURNO_ATIVO, TURMA_ATIVA } from '../config';
import { getDiaSemanaFromIso, getMateriaBlocos } from '../utils/attendance';
import { diaSemAula, momentoDoSemestre, proximaAula } from '../utils/semestre';
import { CumpliceMood } from './CumpliceIcon';
import { AcaoPublicarAviso, AcaoRegistrarFalta } from './tabActions';
import { AulaDoDia } from './hoje/AulaCard';
import { CATALOGO_2026_2 } from '../data/seed2026_2';
import { useFollowToday } from '../hooks/useTodayStr';
import { AulasDoDia } from './hoje/AulasDoDia';
import { AvisosTurma } from './hoje/AvisosTurma';
import { BannerNotificacoes } from './hoje/BannerNotificacoes';
import { OnboardingGrade } from './hoje/OnboardingGrade';
import { ProximasEntregas } from './hoje/ProximasEntregas';
import { RadarSemana } from './hoje/RadarSemana';
import { ResultadoFinal } from './hoje/ResultadoFinal';
import { ResumoCotas } from './hoje/ResumoCotas';
import { ResumoSemestre } from './hoje/ResumoSemestre';

interface TabHojeProps {
  todayStr: string;
  semestreConfig: SemestreConfig;
  catalogo?: CatalogoDisciplina[];
  materias: UserMateria[];
  statsList: MateriaStats[];
  faltas: UserFalta[];
  eventos: UserEvento[];
  comunidadeMap: Record<string, DisciplinaComunidade>;
  semAulaConsensoMap: Record<string, SemAulaConsenso>;
  avisosColetivos: AvisoColetivo[];
  currentUserUid: string;
  userDisplayName?: string;
  isAdmin: boolean;
  heroMood: CumpliceMood;
  notificationPrefs?: NotificationPreferences;
  onActivateNotifications?: () => Promise<{ permission: NotificationPermission | 'unsupported' }>;
  onRecordFalta: AcaoRegistrarFalta;
  onDeleteFalta: (faltaId: string) => Promise<void>;
  onImportPeriodo: (periodo: PeriodoId, selectedCatalogIds?: string[]) => Promise<number>;
  onPublishAviso: AcaoPublicarAviso;
  onConfirmAviso: (avisoId: string) => Promise<void>;
  onDeleteAviso: (avisoId: string) => Promise<void>;
  onOpenCalendario: () => void;
  onOpenGradeSemanal: () => void;
  onOpenAgenda?: () => void;
  onOpenCalendarioDate: (isoDate: string) => void;
  onOpenSimulador: () => void;
  onOpenGrade: () => void;
  onOpenConfig: () => void;
}

export const TabHoje: React.FC<TabHojeProps> = ({
  todayStr,
  semestreConfig,
  catalogo = CATALOGO_2026_2,
  materias,
  statsList,
  faltas,
  eventos,
  comunidadeMap,
  semAulaConsensoMap,
  avisosColetivos,
  currentUserUid,
  userDisplayName,
  isAdmin,
  heroMood,
  notificationPrefs,
  onActivateNotifications,
  onRecordFalta,
  onDeleteFalta,
  onImportPeriodo,
  onPublishAviso,
  onConfirmAviso,
  onDeleteAviso,
  onOpenCalendario,
  onOpenGradeSemanal,
  onOpenAgenda,
  onOpenCalendarioDate,
  onOpenSimulador,
  onOpenGrade,
  onOpenConfig,
}) => {
  const [selectedDayStr, setSelectedDayStr] = useState<string>(todayStr);
  useFollowToday(todayStr, setSelectedDayStr);

  const selectedDow = getDiaSemanaFromIso(selectedDayStr);
  const diaLivre = useMemo(
    () => diaSemAula(selectedDayStr, semestreConfig),
    [selectedDayStr, semestreConfig]
  );

  const aulasDoDia = useMemo(() => {
    if (diaLivre) return [];
    const list: AulaDoDia[] = [];

    const statsMap = new Map(statsList.map((s) => [s.materia.id, s]));
    for (const mat of materias) {
      const dayBlocos = getMateriaBlocos(mat).filter((item) => item.diaSemana === selectedDow);
      if (dayBlocos.length > 0) {
        const totalHoras = dayBlocos.reduce((s, b) => s + b.horas, 0);
        const regs = faltas.filter((f) => f.materiaId === mat.id && f.data === selectedDayStr);
        const horarioResumo = dayBlocos
          .map((b) => `${b.horarioInicio}–${b.horarioFim}`)
          .join(' · ');
        list.push({
          materia: mat,
          horarioResumo,
          horarioInicio: dayBlocos[0].horarioInicio,
          horas: totalHoras,
          registros: regs,
          stats: statsMap.get(mat.id),
        });
      }
    }
    return list.sort((a, b) => a.horarioInicio.localeCompare(b.horarioInicio));
  }, [faltas, materias, selectedDayStr, selectedDow, diaLivre, statsList]);

  const encerrado = momentoDoSemestre(semestreConfig, todayStr) === 'encerrado';
  const proxima = useMemo(
    () => proximaAula(materias, semestreConfig, selectedDayStr),
    [materias, selectedDayStr, semestreConfig]
  );

  const dayMood: CumpliceMood = useMemo(() => {
    if (diaLivre || (selectedDayStr !== todayStr && aulasDoDia.length === 0)) {
      return 'sem_aula';
    }
    if (aulasDoDia.some((a) => a.registros.some((r) => r.tipo === 'programada'))) {
      return 'programado';
    }
    return heroMood;
  }, [aulasDoDia, heroMood, selectedDayStr, diaLivre, todayStr]);

  if (materias.length === 0) {
    return (
      <OnboardingGrade
        semestreConfig={semestreConfig}
        catalogo={catalogo}
        onImportPeriodo={onImportPeriodo}
        onOpenGrade={onOpenGrade}
      />
    );
  }

  return (
    <div className="space-y-4">
      <ResumoSemestre
        todayStr={todayStr}
        semestreConfig={semestreConfig}
        statsList={statsList}
        faltas={faltas}
        mood={dayMood}
      />
      {LEMBRETE_NOTURNO_ATIVO && (
        <BannerNotificacoes
          notificationPrefs={notificationPrefs}
          onActivateNotifications={onActivateNotifications}
        />
      )}
      {encerrado ? (
        <ResultadoFinal statsList={statsList} />
      ) : (
      <AulasDoDia
        proxima={proxima}
        todayStr={todayStr}
        selectedDayStr={selectedDayStr}
        diaLivre={diaLivre}
        aulasDoDia={aulasDoDia}
        semestreConfig={semestreConfig}
        comunidadeMap={comunidadeMap}
        semAulaConsensoMap={semAulaConsensoMap}
        avisosColetivos={avisosColetivos}
        currentUserUid={currentUserUid}
        onSelectDay={setSelectedDayStr}
        onRecordFalta={onRecordFalta}
        onDeleteFalta={onDeleteFalta}
        onPublishAviso={onPublishAviso}
      />
      )}
      <ProximasEntregas
        todayStr={todayStr}
        eventos={eventos}
        onOpenAgenda={onOpenAgenda}
        onOpenCalendario={onOpenCalendario}
        onOpenCalendarioDate={onOpenCalendarioDate}
      />
      {!encerrado && (
        <ResumoCotas
          statsList={statsList}
          faltas={faltas}
          onOpenSimulador={onOpenSimulador}
        />
      )}
      {TURMA_ATIVA && (
      <AvisosTurma
        todayStr={todayStr}
        materias={materias}
        faltas={faltas}
        avisosColetivos={avisosColetivos}
        comunidadeMap={comunidadeMap}
        currentUserUid={currentUserUid}
        userDisplayName={userDisplayName}
        isAdmin={isAdmin}
        onRecordFalta={onRecordFalta}
        onPublishAviso={onPublishAviso}
        onConfirmAviso={onConfirmAviso}
        onDeleteAviso={onDeleteAviso}
        onOpenCalendarioDate={onOpenCalendarioDate}
        onOpenConfig={onOpenConfig}
      />
      )}
      {!encerrado && (
      <RadarSemana
        todayStr={todayStr}
        selectedDayStr={selectedDayStr}
        semestreConfig={semestreConfig}
        materias={materias}
        faltas={faltas}
        onSelectDay={setSelectedDayStr}
        onOpenGradeSemanal={onOpenGradeSemanal}
        onOpenAgenda={onOpenAgenda}
        onOpenCalendario={onOpenCalendario}
      />
      )}
    </div>
  );
};
