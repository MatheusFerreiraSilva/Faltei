import React from 'react';
import { useApp } from '../../contexto';
import { formatarSaldo } from '../../utils/regra';
import { porUrgencia, situacao } from '../../utils/situacao';

/** Fim do semestre: como cada matéria terminou, sem botões de falta. */
export const ResultadoFinal: React.FC = () => {
  const { stats, abrirMateria } = useApp();
  return (
    <div className="bloco">
      <h2>Como você terminou</h2>
      <p className="apoio">Pelas faltas que você registrou. Vale a frequência oficial da UNIRIO.</p>
      {porUrgencia(stats).map((s) => {
        const passou = situacao(s).estado === 'passou';
        return (
          <button
            key={s.materia.id}
            type="button"
            className="linha"
            onClick={(e) => abrirMateria(s.materia.id, e.currentTarget)}
          >
            <span>
              {s.materia.nome}
              <span className="apoio">
                {passou
                  ? s.excedidoPor > 0
                    ? `${formatarSaldo(s.excedidoPor, s.unidade)} acima do limite`
                    : 'Passou do limite em um dos dias'
                  : `Usou ${formatarSaldo(s.consumidoTotal, s.unidade)} de ${formatarSaldo(s.limiteTotal, s.unidade)}`}
              </span>
            </span>
            <span className={`etq ${passou ? 'passou' : ''}`}>{passou ? 'Passou' : 'Dentro'}</span>
          </button>
        );
      })}
    </div>
  );
};
