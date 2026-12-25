import React, { Suspense, useState } from 'react';
import { useApp } from '../../contexto';
import { ResumoSemana } from '../../utils/aulas';
import { situacao } from '../../utils/situacao';
import { corDoHumor } from '../hoje/HeroiHoje';
import { Mascote } from '../../visual/Mascote';

const Resumo = React.lazy(() => import('./ResumoDaSemana'));

/** Cartão vivo da semana: a matéria mais apertada e a porta para o resumo. */
export const CartaoSemana: React.FC<{ resumo: ResumoSemana; foraDoTopo?: string }> = ({ resumo, foraDoTopo }) => {
  const { stats } = useApp();
  const [aberto, setAberto] = useState(false);
  const s = resumo.apertadas.find((a) => a.materia.id !== foraDoTopo) ?? resumo.apertadas[0] ?? stats[0];
  if (!s) return null;
  const c = situacao(s);
  return (
    <>
      <button
        type="button"
        className="cartao"
        style={{ '--cor': corDoHumor(c.humor) } as React.CSSProperties}
        onClick={() => setAberto(true)}
      >
        <span className="mar" style={{ height: 24 + c.fracao * 70 }} />
        <Mascote humor={c.humor} className="mini" />
        <span className="ct">
          <small>{c.estado === 'folga' ? 'Está tudo tranquilo' : 'Mais perto do limite'}</small>
          <strong>{s.materia.nome}</strong>
          <span className="cn num">
            {c.numero}
            <span className="uni">{c.unidade}</span>
          </span>
        </span>
        <span className="cp">
          <span>
            {resumo.faltas === 0
              ? 'Nenhuma falta nesta semana'
              : `${resumo.faltas} ${resumo.faltas === 1 ? 'falta' : 'faltas'} nesta semana`}
          </span>
          <b>Ver resumo</b>
        </span>
      </button>
      <Suspense fallback={null}>{aberto && <Resumo resumo={resumo} onFechar={() => setAberto(false)} />}</Suspense>
    </>
  );
};
