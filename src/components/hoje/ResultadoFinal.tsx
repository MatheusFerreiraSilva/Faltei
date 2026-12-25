import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { MateriaStats } from '../../types/domain';
import { sortMateriasByUrgency } from '../../utils/attendance';
import { formatarSaldo } from '../../utils/regra';

/** Fim do semestre: como cada matéria terminou, sem botões de falta. */
export const ResultadoFinal: React.FC<{ statsList: MateriaStats[] }> = ({ statsList }) => (
  <section className="bento-card p-5 sm:p-7 space-y-4" aria-labelledby="resultado-final">
    <div>
      <h2
        id="resultado-final"
        className="text-lg font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]"
      >
        Como você terminou
      </h2>
      <p className="text-xs text-[#475569] dark:text-[#A5B4FC]">
        Pelas faltas que você registrou. Vale a frequência oficial da UNIRIO.
      </p>
    </div>
    <ul className="divide-y divide-[#CBD5E1] dark:divide-[#24368A]">
      {sortMateriasByUrgency(statsList).map((s) => {
        const passou = s.status === 'ESTOURADO';
        const Icone = passou ? XCircle : CheckCircle2;
        return (
          <li key={s.materia.id} className="py-3 flex items-start gap-3">
            <Icone
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                passou
                  ? 'text-[#C70F69] dark:text-[#FF70B8]'
                  : 'text-[#15803D] dark:text-emerald-400'
              }`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-[#0E1A59] dark:text-[#F8FAFC]">
                {s.materia.nome}
              </p>
              <p className="text-xs text-[#475569] dark:text-[#A5B4FC]">
                {passou
                  ? s.excedidoPor > 0
                    ? `${formatarSaldo(s.excedidoPor, s.unidade)} acima do limite`
                    : 'Passou do limite em um dos dias'
                  : `Dentro do limite: ${formatarSaldo(s.consumidoTotal, s.unidade)} de ${formatarSaldo(s.limiteTotal, s.unidade)}`}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  </section>
);
