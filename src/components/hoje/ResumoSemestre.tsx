import React, { useMemo } from 'react';
import { MateriaStats, SemestreConfig, UserFalta } from '../../types/domain';
import { addDaysIso, getDynamicHeroGreeting, getWeeksRemaining } from '../../utils/attendance';
import { momentoDoSemestre } from '../../utils/semestre';
import { CumpliceIcon, CumpliceMood } from '../CumpliceIcon';

interface ResumoSemestreProps {
  todayStr: string;
  semestreConfig: SemestreConfig;
  statsList: MateriaStats[];
  faltas: UserFalta[];
  mood: CumpliceMood;
}

/** Saudação, semanas restantes e totais de faltas. */
export const ResumoSemestre: React.FC<ResumoSemestreProps> = ({
  todayStr,
  semestreConfig,
  statsList,
  faltas,
  mood,
}) => {
  const weeksRemaining = useMemo(
    () => getWeeksRemaining(semestreConfig, todayStr),
    [semestreConfig, todayStr]
  );

  const greeting = useMemo(
    () => getDynamicHeroGreeting(statsList, faltas, semestreConfig, todayStr),
    [statsList, faltas, semestreConfig, todayStr]
  );

  const next7End = useMemo(() => addDaysIso(todayStr, 7), [todayStr]);
  const faltasProximos7 = useMemo(
    () => faltas.filter((f) => f.data >= todayStr && f.data <= next7End && f.tipo !== 'sem_aula'),
    [faltas, next7End, todayStr]
  );
  const faltasOcorridasTotal = useMemo(
    () => faltas.filter((f) => f.tipo === 'falta').length,
    [faltas]
  );
  const faltasProgramadasTotal = useMemo(
    () => faltas.filter((f) => f.tipo === 'programada').length,
    [faltas]
  );

  return (
    <section className="bento-card p-5 sm:p-7 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-[#94A3B8]">
        <span className="font-mono tabular-nums">
          Semestre {semestreConfig.id}
          {momentoDoSemestre(semestreConfig, todayStr) === 'encerrado' && ' · Encerrado'}
          {momentoDoSemestre(semestreConfig, todayStr) === 'aulas' && (
            <>
              {weeksRemaining === 1 ? ' · Falta ' : ' · Faltam '}
              <strong className="text-[#0E1A59] dark:text-[#F8FAFC] font-extrabold">
                {weeksRemaining}
              </strong>{' '}
              {weeksRemaining === 1 ? 'semana' : 'semanas'} para o fim
            </>
          )}
        </span>
        <span className="font-mono tabular-nums font-semibold">
          {faltasOcorridasTotal} {faltasOcorridasTotal === 1 ? 'falta' : 'faltas'} ·{' '}
          <span
            className={
              faltasProgramadasTotal > 0
                ? 'text-[#EC1580] dark:text-[#FF70B8] font-bold'
                : ''
            }
          >
            {faltasProgramadasTotal} {faltasProgramadasTotal === 1 ? 'programada' : 'programadas'}
          </span>
        </span>
      </div>

      <div className="flex items-start gap-3.5 sm:gap-4">
        <CumpliceIcon mood={mood} size={46} className="shrink-0 mt-0.5" />
        <div className="space-y-1.5 min-w-0">
          <h1 className="text-lg sm:text-xl font-black tracking-tight text-[#0E1A59] dark:text-[#F8FAFC] leading-tight text-balance">
            {greeting.headline}
          </h1>
          <p className="text-xs sm:text-sm text-[#475569] dark:text-[#94A3B8]">
            {greeting.subline}{' '}
            {faltasProximos7.length > 0 && (
              <span className="font-mono tabular-nums text-[#EC1580] dark:text-[#FF70B8] font-bold">
                ({faltasProximos7.length} nos próximos 7 dias)
              </span>
            )}
          </p>
        </div>
      </div>
    </section>
  );
};
