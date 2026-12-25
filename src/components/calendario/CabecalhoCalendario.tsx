import React from 'react';
import {
  BookOpen,
  CalendarClock,
  CalendarDays,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  ListChecks,
  Plus,
  Presentation,
  Users,
} from 'lucide-react';
import { CalendarFilterMode, countMonthSummary, getMonthLabelPtBr } from '../../utils/calendar';

export type ViewMode = 'month' | 'weekly' | 'agenda';

const FILTER_OPTIONS: Array<{ id: CalendarFilterMode; label: string }> = [
  { id: 'all', label: 'Tudo' },
  { id: 'avaliacoes', label: 'Provas e Trabalhos' },
  { id: 'sem_aula', label: 'Não tem aula' },
  { id: 'faltas', label: 'Faltas' },
  { id: 'aulas', label: 'Aulas' },
];

interface CabecalhoCalendarioProps {
  viewMode: ViewMode;
  viewYear: number;
  viewMonth: number;
  activeFilter: CalendarFilterMode;
  monthSummary: ReturnType<typeof countMonthSummary>;
  onChangeViewMode: (mode: ViewMode) => void;
  onChangeFilter: (filter: CalendarFilterMode) => void;
  onShiftMonth: (delta: number) => void;
  onJumpToday: () => void;
  onNewEvento: () => void;
}

/** Modo de visualização, navegação de mês, totais e filtros. */
export const CabecalhoCalendario: React.FC<CabecalhoCalendarioProps> = ({
  viewMode,
  viewYear,
  viewMonth,
  activeFilter,
  monthSummary,
  onChangeViewMode,
  onChangeFilter,
  onShiftMonth,
  onJumpToday,
  onNewEvento,
}) => {
  return (
    <section className="bento-card p-4 sm:p-6 space-y-4" aria-labelledby="calendario-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-2xl bg-[#0E1A59] dark:bg-[#2563EB] text-white flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1
              id="calendario-heading"
              className="text-lg sm:text-xl font-black text-[#0E1A59] dark:text-[#F8FAFC] leading-tight capitalize"
            >
              {viewMode === 'weekly'
                ? 'Grade Horária Semanal'
                : viewMode === 'agenda'
                ? 'Entregas & Provas'
                : getMonthLabelPtBr(viewYear, viewMonth)}
            </h1>
            <p className="text-xs font-semibold text-[#475569] dark:text-[#94A3B8]">
              {viewMode === 'weekly'
                ? 'Blocos proporcionais de 07:00 às 19:00 · Toque em qualquer aula para registrar ou editar'
                : viewMode === 'agenda'
                ? 'Linha do tempo condensada com provas, testes, seminários e trabalhos'
                : 'Toque em qualquer dia para ver aulas, provas, trabalhos ou avisos de sem aula'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Segmented Control: Mês | Grade Semanal | Entregas & Provas */}
          <div
            className="inline-flex flex-wrap p-1 rounded-xl bg-[#E6E9F0] dark:bg-[#091036] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A]"
            role="group"
            aria-label="Modo de visualização do calendário"
          >
            <button
              type="button"
              data-testid="btn-calendario-mes"
              aria-pressed={viewMode === 'month'}
              onClick={() => onChangeViewMode('month')}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap ${
                viewMode === 'month'
                  ? 'bg-white dark:bg-[#142263] text-[#0E1A59] dark:text-[#F8FAFC] shadow-sm'
                  : 'text-[#475569] dark:text-[#A5B4FC] hover:text-[#0E1A59] dark:hover:text-white'
              }`}
            >
              Mês
            </button>
            <button
              type="button"
              data-testid="btn-grade-semanal"
              aria-pressed={viewMode === 'weekly'}
              onClick={() => onChangeViewMode('weekly')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                viewMode === 'weekly'
                  ? 'bg-[#0E1A59] dark:bg-[#2563EB] text-white shadow-sm'
                  : 'text-[#0E1A59] dark:text-[#A5B4FC] hover:bg-white/70 dark:hover:bg-[#142263]'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5 text-[#EC1580] dark:text-[#FF4DA6]" aria-hidden="true" />
              <span>Grade Semanal</span>
            </button>
            <button
              type="button"
              data-testid="btn-agenda-entregas"
              aria-pressed={viewMode === 'agenda'}
              onClick={() => onChangeViewMode('agenda')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                viewMode === 'agenda'
                  ? 'bg-[#EC1580] text-white shadow-sm'
                  : 'text-[#0E1A59] dark:text-[#A5B4FC] hover:bg-white/70 dark:hover:bg-[#142263]'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Entregas &amp; Provas</span>
            </button>
          </div>

          {viewMode === 'month' && (
            <div className="flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => onShiftMonth(-1)}
                aria-label="Mês anterior"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-[#0E1A59] dark:text-[#F8FAFC] hover:border-[#0E1A59] dark:hover:border-[#60A5FA] flex items-center justify-center transition-colors"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onJumpToday}
                className="min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] hover:border-[#0E1A59] dark:hover:border-[#60A5FA] transition-colors whitespace-nowrap"
              >
                Hoje
              </button>
              <button
                type="button"
                onClick={() => onShiftMonth(1)}
                aria-label="Próximo mês"
                className="min-h-[44px] min-w-[44px] rounded-xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] text-[#0E1A59] dark:text-[#F8FAFC] hover:border-[#0E1A59] dark:hover:border-[#60A5FA] flex items-center justify-center transition-colors"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNewEvento()}
                className="min-h-[44px] px-3.5 rounded-xl bg-[#EC1580] text-white text-xs font-extrabold hover:bg-[#d11170] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Novo evento</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {viewMode === 'month' && (
        <>
          {/* Month KPI Summary Strip */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-[#475569] dark:text-[#94A3B8] border-t border-[#CBD5E1]/70 dark:border-[#24368A] pt-3">
            <span className="inline-flex items-center gap-1.5 text-[#BE185D] dark:text-[#FF70B8] font-extrabold">
              <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-mono tabular-nums">{monthSummary.provas}</span>
              <span>{monthSummary.provas === 1 ? 'prova' : 'provas'}</span>
            </span>
            <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#24368A]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#6D28D9] dark:text-violet-300 font-extrabold">
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-mono tabular-nums">{monthSummary.trabalhos}</span>
              <span>{monthSummary.trabalhos === 1 ? 'trabalho' : 'trabalhos'}</span>
            </span>
            <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#24368A]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#0369A1] dark:text-sky-300 font-extrabold">
              <Presentation className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-mono tabular-nums">{monthSummary.seminarios}</span>
              <span>{monthSummary.seminarios === 1 ? 'seminário' : 'seminários'}</span>
            </span>
            <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#24368A]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#15803D] dark:text-emerald-300 font-extrabold">
              <CalendarOff className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-mono tabular-nums">{monthSummary.semAula}</span>
              <span>sem aula</span>
            </span>
            <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#24368A]">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#0E1A59] dark:text-[#60A5FA] font-bold">
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-mono tabular-nums">{monthSummary.aulas}</span>
              <span>aulas no mês</span>
            </span>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrar calendário">
            {FILTER_OPTIONS.map((f) => {
              const active = activeFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onChangeFilter(f.id)}
                  className={`min-h-[36px] px-3 rounded-xl text-xs font-extrabold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#0E1A59] text-white dark:bg-[#2563EB]'
                      : 'bg-[#E6E9F0]/70 dark:bg-[#142263] text-[#475569] dark:text-[#A5B4FC] hover:text-[#0E1A59] dark:hover:text-white border border-[#CBD5E1] dark:border-[#24368A]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
};
