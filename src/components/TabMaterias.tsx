import React from 'react';
import { useApp } from '../contexto';
import { MateriaStats } from '../types/domain';
import { momentoDoSemestre } from '../utils/semestre';
import { fraseFinal, porUrgencia, semRisco, situacao } from '../utils/situacao';
import { Icone } from '../visual/Icone';
import { SemMaterias } from './SemMaterias';

const Cartao: React.FC<{ s: MateriaStats; acabou: boolean }> = ({ s, acabou }) => {
  const { abrirMateria } = useApp();
  const c = situacao(s);
  return (
    <button
      type="button"
      className="materia"
      data-materia={s.materia.id}
      onClick={(e) => abrirMateria(s.materia.id, e.currentTarget)}
    >
      <span className={`tanque tq-${c.estado}`}>
        <i style={{ '--n': `${c.fracao * 88}%` } as React.CSSProperties} />
      </span>
      <span>
        <strong>{s.materia.nome}</strong>
        <span className="apoio">{acabou ? fraseFinal(s) : c.frase}</span>
      </span>
      <span className="q num">
        {c.numero}
        <small aria-hidden="true">{c.unidade === 'h' ? 'h' : '×'}</small>
        <span className="so">{c.unidade === 'h' ? ' horas' : ` ${c.unidade}`}</span>
      </span>
    </button>
  );
};

export const TabMaterias: React.FC<{ onRetrospectiva: () => void }> = ({ onRetrospectiva }) => {
  const { stats, store } = useApp();
  const acabou = momentoDoSemestre(store.semestreConfig, store.todayStr) === 'encerrado';
  const lista = porUrgencia(stats);
  const grupos: Array<[string, MateriaStats[]]> = [
    [acabou ? 'No limite ou perto dele' : 'Pedem atenção', lista.filter((s) => !semRisco(s))],
    [acabou ? 'Com folga' : 'Tranquilas', lista.filter(semRisco)],
  ];
  return (
    <div className="pag">
      <header>
        <h1>{acabou ? 'Quanto sobrou' : 'Quanto sobra'}</h1>
      </header>
      {lista.length === 0 && <SemMaterias />}
      {grupos.map(
        ([titulo, itens]) =>
          itens.length > 0 && (
            <section key={titulo}>
              <h2>{titulo}</h2>
              <div className="painel" style={{ marginTop: 8 }}>
                {itens.map((s) => (
                  <Cartao key={s.materia.id} s={s} acabou={acabou} />
                ))}
              </div>
            </section>
          )
      )}
      {lista.some((s) => s.unidade !== 'h') && (
        <p className="apoio">h são horas. × são faltas, nas matérias em que você conta por número.</p>
      )}
      {lista.length > 0 && (
        <button type="button" className="linha" onClick={onRetrospectiva}>
          <span>Retrospectiva do semestre</span>
          <Icone nome="vai" />
        </button>
      )}
    </div>
  );
};
