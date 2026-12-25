import React, { useMemo } from 'react';
import { ArrowRight, CalendarCheck, CalendarDays } from 'lucide-react';
import { UserEvento } from '../../types/domain';
import { addDaysIso, formatDatePtBr } from '../../utils/attendance';
import { getCalendarBadgeMeta } from '../../utils/calendar';

interface ProximasEntregasProps {
  todayStr: string;
  eventos: UserEvento[];
  onOpenAgenda?: () => void;
  onOpenCalendario: () => void;
  onOpenCalendarioDate: (isoDate: string) => void;
}

/** Provas e entregas dos próximos 14 dias. */
export const ProximasEntregas: React.FC<ProximasEntregasProps> = ({
  todayStr,
  eventos,
  onOpenAgenda,
  onOpenCalendario,
  onOpenCalendarioDate,
}) => {
  const next14End = useMemo(() => addDaysIso(todayStr, 14), [todayStr]);
  const upcomingAcademicEvents = useMemo(() => {
    return eventos
      .filter((ev) => ev.data >= todayStr && ev.data <= next14End && ev.tipo !== 'sem_aula')
      .sort((a, b) => a.data.localeCompare(b.data))
      .slice(0, 4);
  }, [eventos, next14End, todayStr]);

  if (upcomingAcademicEvents.length === 0) return null;

  return (
    <section
      className="bento-card p-5 sm:p-6 space-y-3"
      aria-labelledby="proximas-entregas-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-[#EC1580]" aria-hidden="true" />
          <h2
            id="proximas-entregas-heading"
            className="text-sm sm:text-base font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]"
          >
            Próximas provas e entregas (14 dias)
          </h2>
        </div>
        <div className="flex items-center gap-3">
          {onOpenAgenda && (
            <button
              type="button"
              data-testid="hoje-open-agenda"
              onClick={onOpenAgenda}
              className="text-xs font-extrabold text-[#EC1580] dark:text-[#FF70B8] hover:underline inline-flex items-center gap-1"
            >
              <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Entregas &amp; Provas</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenCalendario}
            className="text-xs font-extrabold text-[#0E1A59] dark:text-[#60A5FA] hover:text-[#EC1580] dark:hover:text-[#FF70B8] inline-flex items-center gap-1"
          >
            <span>Ver no calendário</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {upcomingAcademicEvents.map((ev) => {
          const meta = getCalendarBadgeMeta(ev.tipo);
          return (
            <button
              key={ev.id}
              type="button"
              onClick={() => onOpenCalendarioDate(ev.data)}
              className="rounded-2xl bg-white dark:bg-[#142263] border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] hover:border-[#0E1A59] dark:hover:border-[#3B52B8] p-3 text-left transition-all flex items-start justify-between gap-2"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded-full border text-[10px] font-extrabold whitespace-nowrap ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] font-bold text-[#475569] dark:text-[#A5B4FC]">
                    {formatDatePtBr(ev.data)}
                    {ev.horario ? ` · ${ev.horario}` : ''}
                  </span>
                </div>
                <p className="text-xs font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] truncate">
                  {ev.disciplinaNome}
                </p>
                <p className="text-[11px] font-semibold text-[#475569] dark:text-[#94A3B8] truncate">
                  {ev.titulo}
                </p>
              </div>
              <ArrowRight
                className="w-4 h-4 text-[#475569] dark:text-[#A5B4FC] shrink-0 mt-1"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
};
