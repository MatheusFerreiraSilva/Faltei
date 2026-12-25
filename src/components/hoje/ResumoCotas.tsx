import React, { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { MateriaStats, UserFalta } from '../../types/domain';

interface ResumoCotasProps {
  statsList: MateriaStats[];
  faltas: UserFalta[];
  onOpenSimulador: () => void;
}

/** Margem média livre e atalho para o simulador. */
export const ResumoCotas: React.FC<ResumoCotasProps> = ({
  statsList,
  faltas,
  onOpenSimulador,
}) => {
  const faltasProgramadasTotal = useMemo(
    () => faltas.filter((f) => f.tipo === 'programada').length,
    [faltas]
  );

  const margemMediaLivre = useMemo(() => {
    if (statsList.length === 0) return 100;
    const sumFree = statsList.reduce((acc, s) => acc + Math.max(0, 100 - s.percentualConsumido), 0);
    return Math.round(sumFree / statsList.length);
  }, [statsList]);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <section className="bento-card p-6 flex flex-col justify-between space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#475569] dark:text-[#A5B4FC]">
            Cota global disponível
          </p>
          <p className="text-2xl font-extrabold font-mono tabular-nums text-[#0E1A59] dark:text-[#F8FAFC]">
            {margemMediaLivre}%
          </p>
        </div>
        <div className="flex items-center justify-between text-xs text-[#475569] dark:text-[#94A3B8] pt-2 border-t-[1.5px] border-[#CBD5E1] dark:border-[#24368A]">
          <span>Margem média livre</span>
          <span className="font-mono tabular-nums font-bold text-[#EC1580] dark:text-[#FF70B8]">
            {faltasProgramadasTotal} programada(s)
          </span>
        </div>
      </section>

      <section className="bento-card p-6 flex flex-col justify-between space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-bold text-[#475569] dark:text-[#A5B4FC]">
            Planejador de folgas
          </p>
          <p className="text-base font-extrabold text-[#0E1A59] dark:text-[#F8FAFC] leading-snug">
            Quer emendar um feriado ou faltar amanhã?
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenSimulador}
          className="min-h-[44px] w-full rounded-xl bg-[#0E1A59] dark:bg-[#2563EB] text-white text-xs font-extrabold flex items-center justify-center gap-2 hover:bg-[#14267D] dark:hover:bg-[#3B82F6] active:scale-[0.98] transition-all whitespace-nowrap"
        >
          <span>Testar emenda de feriado</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </section>
    </div>
  );
};
