import React, { useMemo } from 'react';
import { SEMESTRE_2026_2 } from '../data/seed2026_2';
import { SemestreConfig, UserFalta, UserMateria } from '../types/domain';
import { calculateMateriaStats } from '../utils/attendance';
import { formatarSaldo } from '../utils/regra';

interface SemestresAnterioresProps {
  materias: UserMateria[];
  faltas: UserFalta[];
  semestreAtual: SemestreConfig;
  todayStr: string;
}

/** Matérias de semestres passados, só para consulta. */
export const SemestresAnteriores: React.FC<SemestresAnterioresProps> = ({
  materias,
  faltas,
  semestreAtual,
  todayStr,
}) => {
  const grupos = useMemo(() => {
    const porSemestre = new Map<string, UserMateria[]>();
    for (const m of materias) {
      porSemestre.set(m.semestreId, [...(porSemestre.get(m.semestreId) || []), m]);
    }
    return [...porSemestre.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [materias]);

  if (grupos.length === 0) return null;

  return (
    <section className="space-y-2" aria-labelledby="semestres-anteriores">
      <h3
        id="semestres-anteriores"
        className="text-sm font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]"
      >
        Semestres anteriores
      </h3>
      {grupos.map(([id, lista]) => {
        const semestre = id === SEMESTRE_2026_2.id ? SEMESTRE_2026_2 : { ...semestreAtual, id };
        return (
          <details
            key={id}
            className="rounded-2xl border-[1.5px] border-[#CBD5E1] dark:border-[#24368A] px-4"
          >
            <summary className="min-h-[48px] flex items-center justify-between gap-2 cursor-pointer text-sm font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
              <span>{id}</span>
              <span className="text-xs font-semibold text-[#475569] dark:text-[#A5B4FC]">
                {lista.length} {lista.length === 1 ? 'matéria' : 'matérias'}
              </span>
            </summary>
            <ul className="pb-3 space-y-2">
              {lista.map((m) => {
                const s = calculateMateriaStats(m, faltas, semestre, todayStr);
                return (
                  <li key={m.id} className="flex items-start justify-between gap-3 text-sm">
                    <span className="font-semibold text-[#0E1A59] dark:text-[#F8FAFC]">{m.nome}</span>
                    <span className="shrink-0 tabular-nums text-[#475569] dark:text-[#A5B4FC]">
                      {s.excedidoPor > 0
                        ? `${formatarSaldo(s.excedidoPor, s.unidade)} acima`
                        : `${formatarSaldo(s.consumidoTotal, s.unidade)} de ${formatarSaldo(s.limiteTotal, s.unidade)}`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
    </section>
  );
};
