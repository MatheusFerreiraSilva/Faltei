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
    <section aria-labelledby="semestres-anteriores">
      <h2 id="semestres-anteriores">Semestres anteriores</h2>
      <div className="painel">
        {grupos.map(([id, lista]) => {
          const semestre = id === SEMESTRE_2026_2.id ? SEMESTRE_2026_2 : { ...semestreAtual, id };
          return (
            <details key={id}>
              <summary className="linha">
                <span>{id}</span>
                <span className="apoio">
                  {lista.length} {lista.length === 1 ? 'matéria' : 'matérias'}
                </span>
              </summary>
              <ul>
                {lista.map((m) => {
                  const s = calculateMateriaStats(m, faltas, semestre, todayStr);
                  return (
                    <li key={m.id} className="linha">
                      <span>{m.nome}</span>
                      <span className="apoio num">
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
      </div>
    </section>
  );
};
