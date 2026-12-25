import React, { useMemo } from 'react';
import { ArrowRight, CalendarCheck } from 'lucide-react';
import { DiaSemana, SemestreConfig, UserFalta, UserMateria } from '../../types/domain';
import {
  DIA_SEMANA_LABELS,
  getDiaSemanaFromIso,
  getWeekDatesIso,
} from '../../utils/attendance';
import { diaSemAula } from '../../utils/semestre';

interface RadarSemanaProps {
  todayStr: string;
  selectedDayStr: string;
  semestreConfig: SemestreConfig;
  materias: UserMateria[];
  faltas: UserFalta[];
  onSelectDay: (isoDate: string) => void;
  onOpenGradeSemanal: () => void;
  onOpenAgenda?: () => void;
  onOpenCalendario: () => void;
}

/** Faixa de segunda a sábado com o estado de cada dia. */
export const RadarSemana: React.FC<RadarSemanaProps> = ({
  todayStr,
  selectedDayStr,
  semestreConfig,
  materias,
  faltas,
  onSelectDay,
  onOpenGradeSemanal,
  onOpenAgenda,
  onOpenCalendario,
}) => {
  const weekDates = useMemo(() => getWeekDatesIso(todayStr), [todayStr]);

  return (
    <section className="bento-card p-5 sm:p-6 space-y-3" aria-labelledby="radar-semana-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="radar-semana-heading"
            className="text-sm font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]"
          >
            Radar da semana
          </h2>
          <span className="text-xs text-[#475569] dark:text-[#94A3B8]">
            Toque em um dia para ver aulas
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenGradeSemanal}
            className="min-h-[36px] px-3 rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-[11px] font-extrabold hover:bg-[#14267D] dark:hover:bg-[#3B82F6] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>Grade Semanal</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          {onOpenAgenda && (
            <button
              type="button"
              data-testid="radar-open-agenda"
              onClick={onOpenAgenda}
              className="min-h-[36px] px-3 rounded-xl bg-[#FCE7F3] dark:bg-[#EC1580]/15 border border-[#F9A8D4] dark:border-[#EC1580]/50 text-[11px] font-extrabold text-[#BE185D] dark:text-[#FF70B8] hover:border-[#EC1580] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <CalendarCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Entregas &amp; Provas</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenCalendario}
            className="min-h-[36px] px-3 rounded-xl bg-[#E6E9F0]/70 dark:bg-[#142263] border border-[#CBD5E1] dark:border-[#24368A] text-[11px] font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] hover:border-[#0E1A59] dark:hover:border-[#3B52B8] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>Abrir calendário</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
        {weekDates.map((dStr) => {
          const dow = getDiaSemanaFromIso(dStr) as DiaSemana;
          const diaLivre = diaSemAula(dStr, semestreConfig);
          const hasClass =
            !diaLivre && materias.some((m) => m.horarios.some((h) => h.diaSemana === dow));
          const hasProgramada = faltas.some((f) => f.data === dStr && f.tipo === 'programada');
          const hasFalta = faltas.some((f) => f.data === dStr && f.tipo === 'falta');
          const isSelected = selectedDayStr === dStr;
          const isToday = dStr === todayStr;

          return (
            <button
              key={dStr}
              type="button"
              onClick={() => onSelectDay(dStr)}
              className={`min-h-[68px] rounded-2xl border-[1.5px] p-1.5 sm:p-2 flex flex-col items-center justify-between transition-all active:scale-95 ${
                isSelected
                  ? 'bg-[#0E1A59] dark:bg-[#2563EB] text-white border-[#0E1A59] dark:border-[#3B82F6]'
                  : hasProgramada
                  ? 'bg-[#FCE7F3] dark:bg-[#EC1580]/15 text-[#0E1A59] dark:text-[#F8FAFC] border-[#EC1580]/50 dark:border-[#EC1580]'
                  : 'bg-[#E6E9F0]/50 dark:bg-[#142263] text-[#0E1A59] dark:text-[#F8FAFC] border-[#CBD5E1] dark:border-[#24368A] hover:border-[#94A3B8] dark:hover:border-[#3B52B8]'
              }`}
            >
              <span
                className={`text-[11px] font-bold ${
                  isSelected ? 'text-indigo-200 dark:text-blue-100' : 'text-[#475569] dark:text-[#A5B4FC]'
                }`}
              >
                {DIA_SEMANA_LABELS[dow].short}
              </span>
              <span className="font-mono tabular-nums text-sm font-extrabold">
                {dStr.slice(8, 10)}
              </span>
              <span
                className={`text-[10px] font-bold ${
                  !isSelected && hasProgramada ? 'text-[#BE185D] dark:text-[#FF70B8]' : ''
                }`}
              >
                {diaLivre
                  ? diaLivre.rotulo
                  : hasProgramada
                  ? 'Folga'
                  : hasFalta
                  ? 'Falta'
                  : hasClass
                  ? isToday
                    ? 'Hoje'
                    : 'Aula'
                  : 'Livre'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
