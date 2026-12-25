import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AvisoColetivo,
  DisciplinaComunidade,
  SemAulaConsenso,
  SemestreConfig,
  UserEvento,
  UserEventoTipo,
  UserFalta,
  UserMateria,
} from '../types/domain';
import {
  CalendarFilterMode,
  buildCalendarMonthCells,
  countMonthSummary,
  parseYearMonthFromIso,
  shiftYearMonth,
} from '../utils/calendar';
import { AcaoAdicionarEvento, AcaoPublicarAviso, AcaoRegistrarFalta } from './tabActions';
import { CabecalhoCalendario, ViewMode } from './calendario/CabecalhoCalendario';
import { useFollowToday } from '../hooks/useTodayStr';
import { CondensedAgendaView } from './CondensedAgendaView';
import { WeeklyScheduleView } from './WeeklyScheduleView';
import { useEventoForm } from './calendario/useEventoForm';
import { DiaSelecionado } from './calendario/DiaSelecionado';
import { GradeMensal } from './calendario/GradeMensal';

interface TabCalendarioProps {
  todayStr: string;
  semestreConfig: SemestreConfig;
  materias: UserMateria[];
  faltas: UserFalta[];
  eventos: UserEvento[];
  comunidadeMap: Record<string, DisciplinaComunidade>;
  semAulaConsensoMap: Record<string, SemAulaConsenso>;
  avisosColetivos: AvisoColetivo[];
  requestedDate?: { iso: string; nonce: number } | null;
  requestedView?: { mode: ViewMode; nonce: number } | null;
  currentUserUid: string;
  isAdmin: boolean;
  onAddEvento: AcaoAdicionarEvento;
  onDeleteEvento: (eventoId: string) => Promise<void>;
  onPublishAviso: AcaoPublicarAviso;
  onConfirmAviso: (avisoId: string) => Promise<void>;
  onDeleteAviso: (avisoId: string) => Promise<void>;
  onRecordFalta: AcaoRegistrarFalta;
  onDeleteFalta: (faltaId: string) => Promise<void>;
  onOpenGrade: () => void;
}

export const TabCalendario: React.FC<TabCalendarioProps> = ({
  todayStr,
  semestreConfig,
  materias,
  faltas,
  eventos,
  comunidadeMap,
  semAulaConsensoMap,
  avisosColetivos,
  requestedDate,
  requestedView,
  currentUserUid,
  isAdmin,
  onAddEvento,
  onDeleteEvento,
  onPublishAviso,
  onConfirmAviso,
  onDeleteAviso,
  onRecordFalta,
  onDeleteFalta,
  onOpenGrade,
}) => {
  const initialYm = useMemo(() => parseYearMonthFromIso(todayStr), [todayStr]);
  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [viewYear, setViewYear] = useState<number>(initialYm.year);
  const [viewMonth, setViewMonth] = useState<number>(initialYm.monthIndex0);
  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [activeFilter, setActiveFilter] = useState<CalendarFilterMode>('all');
  useFollowToday(todayStr, setSelectedDate);

  const form = useEventoForm({ data: selectedDate, materias, onAddEvento, onPublishAviso });

  const detailRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!requestedDate?.iso) return;
    setSelectedDate(requestedDate.iso);
    const ym = parseYearMonthFromIso(requestedDate.iso);
    setViewYear(ym.year);
    setViewMonth(ym.monthIndex0);
  }, [requestedDate]);

  useEffect(() => {
    if (!requestedView?.mode) return;
    setViewMode(requestedView.mode);
  }, [requestedView]);

  const cells = useMemo(
    () =>
      buildCalendarMonthCells({
        year: viewYear,
        monthIndex0: viewMonth,
        todayStr,
        semestreConfig,
        materias,
        faltas,
        eventos,
        avisosColetivos,
        semAulaConsensoMap,
        activeFilter,
      }),
    [
      activeFilter,
      avisosColetivos,
      eventos,
      faltas,
      materias,
      semAulaConsensoMap,
      semestreConfig,
      todayStr,
      viewMonth,
      viewYear,
    ]
  );

  const monthSummary = useMemo(() => countMonthSummary(cells), [cells]);

  const selectedCell = useMemo(
    () => cells.find((c) => c.isoDate === selectedDate) || cells.find((c) => c.isToday) || cells[0],
    [cells, selectedDate]
  );

  const handleShiftMonth = (delta: number) => {
    const next = shiftYearMonth(viewYear, viewMonth, delta);
    setViewYear(next.year);
    setViewMonth(next.monthIndex0);
  };

  const handleJumpToday = () => {
    const ym = parseYearMonthFromIso(todayStr);
    setViewYear(ym.year);
    setViewMonth(ym.monthIndex0);
    setSelectedDate(todayStr);
  };

  const handleSelectDay = (isoDate: string) => {
    setSelectedDate(isoDate);
    const ym = parseYearMonthFromIso(isoDate);
    if (ym.year !== viewYear || ym.monthIndex0 !== viewMonth) {
      setViewYear(ym.year);
      setViewMonth(ym.monthIndex0);
    }
  };

  const handleOpenCreateForm = (presetTipo?: UserEventoTipo) => {
    form.openForm(presetTipo);
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setTimeout(() => {
        detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  return (
    <div className="space-y-4">
      <CabecalhoCalendario
        viewMode={viewMode}
        viewYear={viewYear}
        viewMonth={viewMonth}
        activeFilter={activeFilter}
        monthSummary={monthSummary}
        onChangeViewMode={setViewMode}
        onChangeFilter={setActiveFilter}
        onShiftMonth={handleShiftMonth}
        onJumpToday={handleJumpToday}
        onNewEvento={() => handleOpenCreateForm()}
      />

      {viewMode === 'agenda' ? (
        <CondensedAgendaView
          todayStr={todayStr}
          semestreConfig={semestreConfig}
          materias={materias}
          faltas={faltas}
          eventos={eventos}
          avisosColetivos={avisosColetivos}
          currentUserUid={currentUserUid}
          isAdmin={isAdmin}
          onAddEvento={onAddEvento}
          onDeleteEvento={onDeleteEvento}
          onPublishAviso={onPublishAviso}
          onConfirmAviso={onConfirmAviso}
          onDeleteAviso={onDeleteAviso}
          onOpenDateInMonth={(iso) => {
            handleSelectDay(iso);
            setViewMode('month');
          }}
        />
      ) : viewMode === 'weekly' ? (
        <WeeklyScheduleView
          todayStr={todayStr}
          semestreConfig={semestreConfig}
          materias={materias}
          faltas={faltas}
          eventos={eventos}
          comunidadeMap={comunidadeMap}
          semAulaConsensoMap={semAulaConsensoMap}
          avisosColetivos={avisosColetivos}
          requestedDate={requestedDate}
          onRecordFalta={onRecordFalta}
          onDeleteFalta={onDeleteFalta}
          onAddEvento={onAddEvento}
          onOpenGrade={onOpenGrade}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1.72fr_1fr] gap-4 items-start">
          <GradeMensal
            cells={cells}
            selectedDate={selectedDate}
            onSelectDay={handleSelectDay}
          />
          <DiaSelecionado
            sectionRef={detailRef}
            todayStr={todayStr}
            selectedDate={selectedDate}
            selectedCell={selectedCell}
            form={form}
            semestreConfig={semestreConfig}
            materias={materias}
            faltas={faltas}
            eventos={eventos}
            comunidadeMap={comunidadeMap}
            semAulaConsensoMap={semAulaConsensoMap}
            avisosColetivos={avisosColetivos}
            currentUserUid={currentUserUid}
            isAdmin={isAdmin}
            onNewEvento={handleOpenCreateForm}
            onAddEvento={onAddEvento}
            onDeleteEvento={onDeleteEvento}
            onConfirmAviso={onConfirmAviso}
            onDeleteAviso={onDeleteAviso}
            onRecordFalta={onRecordFalta}
            onDeleteFalta={onDeleteFalta}
            onOpenGrade={onOpenGrade}
          />
        </div>
      )}
    </div>
  );
};
