import React from 'react';
import { BookOpen } from 'lucide-react';
import {
  CalendarBadgeType,
  buildCalendarMonthCells,
  getCalendarBadgeMeta,
  getMonthLabelPtBr,
  parseYearMonthFromIso,
} from '../../utils/calendar';
import { renderBadgeIcon } from './badgeIcon';

const WEEKDAY_HEADERS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

interface GradeMensalProps {
  cells: ReturnType<typeof buildCalendarMonthCells>;
  selectedDate: string;
  onSelectDay: (isoDate: string) => void;
}

/** Grade do mês com ícones por dia e legenda. */
export const GradeMensal: React.FC<GradeMensalProps> = ({
  cells,
  selectedDate,
  onSelectDay,
}) => {
  return (
    <section className="bento-card p-3 sm:p-5 space-y-3" aria-label="Grade mensal do calendário">
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
        {WEEKDAY_HEADERS.map((wd) => (
          <div
            key={wd}
            className="py-1.5 text-[11px] font-extrabold text-[#475569] dark:text-[#A5B4FC] tracking-tight"
          >
            {wd}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1 sm:gap-1.5" data-testid="calendar-month-grid">
        {cells.map((cell) => {
          const isSelected = cell.isoDate === selectedDate;
          const priorityBadges = cell.iconSummary.filter((b) => b !== 'aula');
          const hasAula = cell.iconSummary.includes('aula');
          const shownBadges = priorityBadges.slice(0, 3);
          const extraCount = Math.max(0, priorityBadges.length - shownBadges.length);

          const cellYm = parseYearMonthFromIso(cell.isoDate);
          const ariaDescParts = [
            `${cell.dayNumber} de ${getMonthLabelPtBr(cellYm.year, cellYm.monthIndex0)}`,
            cell.isToday ? 'Hoje' : '',
            ...priorityBadges.map((b) => getCalendarBadgeMeta(b).label),
            cell.classesCount > 0 ? `${cell.classesCount} aula(s)` : '',
          ].filter(Boolean);

          return (
            <button
              key={cell.isoDate}
              type="button"
              onClick={() => onSelectDay(cell.isoDate)}
              aria-label={ariaDescParts.join(', ')}
              aria-pressed={isSelected}
              className={`relative min-h-[70px] sm:min-h-[98px] rounded-2xl border-[1.5px] p-1 sm:p-2 flex flex-col justify-between text-left transition-all active:scale-[0.98] ${
                isSelected
                  ? 'bg-[#0E1A59] dark:bg-[#2563EB] text-white border-[#0E1A59] dark:border-[#60A5FA] ring-2 ring-[#EC1580]/70 ring-offset-1 dark:ring-offset-[#060B26]'
                  : cell.isToday
                  ? 'bg-[#FCE7F3]/45 dark:bg-[#EC1580]/15 text-[#0E1A59] dark:text-[#F8FAFC] border-[#EC1580]'
                  : cell.inCurrentMonth
                  ? 'bg-white dark:bg-[#142263] text-[#0E1A59] dark:text-[#F8FAFC] border-[#CBD5E1] dark:border-[#24368A] hover:border-[#0E1A59] dark:hover:border-[#60A5FA]'
                  : 'bg-[#E6E9F0]/45 dark:bg-[#091036] text-[#94A3B8] dark:text-[#64748B] border-[#CBD5E1]/60 dark:border-[#1E2E78] hover:border-[#94A3B8]'
              }`}
            >
              {/* Day Number + Class Count */}
              <div className="flex items-center justify-between gap-0.5 w-full">
                <span
                  className={`inline-flex items-center justify-center font-mono tabular-nums text-xs sm:text-sm font-extrabold leading-none ${
                    cell.isToday && !isSelected
                      ? 'w-6 h-6 rounded-full bg-[#EC1580] text-white'
                      : isSelected
                      ? 'text-white'
                      : ''
                  }`}
                >
                  {cell.dayNumber}
                </span>

                {hasAula && (
                  <span
                    title={`${cell.classesCount} aula(s) prevista(s)`}
                    className={`inline-flex items-center gap-0.5 font-mono tabular-nums text-[9px] sm:text-[10px] font-bold px-1 py-0.5 rounded-md ${
                      isSelected
                        ? 'bg-white/15 text-indigo-100'
                        : 'bg-[#E6E9F0] dark:bg-[#0D1644] text-[#475569] dark:text-[#A5B4FC]'
                    }`}
                  >
                    <BookOpen className="w-2.5 h-2.5 shrink-0 hidden sm:inline" aria-hidden="true" />
                    <span>{cell.classesCount}</span>
                  </span>
                )}
              </div>

              {/* Event & Status Icons inside the cell */}
              <div className="flex flex-wrap items-center gap-1 mt-1 w-full">
                {shownBadges.map((bType) => {
                  const meta = getCalendarBadgeMeta(bType);
                  return (
                    <span
                      key={bType}
                      title={meta.label}
                      className={`inline-flex items-center gap-0.5 sm:gap-1 rounded-lg border px-1 py-0.5 text-[9px] font-extrabold leading-none whitespace-nowrap ${
                        isSelected
                          ? 'bg-white/20 text-white border-white/30'
                          : meta.badgeClass
                      }`}
                    >
                      {renderBadgeIcon(bType, 'w-2.5 h-2.5 sm:w-3 sm:h-3 shrink-0')}
                      <span className="hidden sm:inline">{meta.shortLabel}</span>
                    </span>
                  );
                })}
                {extraCount > 0 && (
                  <span
                    className={`text-[9px] font-mono tabular-nums font-extrabold ${
                      isSelected ? 'text-indigo-200' : 'text-[#475569] dark:text-[#A5B4FC]'
                    }`}
                  >
                    +{extraCount}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Icon Legend */}
      <div className="pt-2 border-t border-[#CBD5E1]/70 dark:border-[#24368A] flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#475569] dark:text-[#94A3B8]">
        {(
          [
            'prova',
            'trabalho',
            'trabalho_grupo',
            'seminario',
            'sem_aula',
            'mudanca_sala',
            'falta',
            'aula',
          ] as CalendarBadgeType[]
        ).map((bType) => {
          const meta = getCalendarBadgeMeta(bType);
          return (
            <span key={bType} className="inline-flex items-center gap-1">
              <span
                className={`w-5 h-5 rounded-md border inline-flex items-center justify-center ${meta.badgeClass}`}
              >
                {renderBadgeIcon(bType, 'w-3 h-3')}
              </span>
              <span>{meta.shortLabel}</span>
            </span>
          );
        })}
      </div>
    </section>
  );
};
