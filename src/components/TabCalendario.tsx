import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../contexto';
import { addDaysIso, getDiaSemanaFromIso } from '../utils/attendance';
import { detalheDoEvento, gastaSaldo, tituloDoEvento } from '../utils/aulas';
import { dataCurta, dataLonga, dataRelativa, faixaDeDias, maiuscula, numeroDoDia } from '../utils/datas';
import { Icone } from '../visual/Icone';
import { anima, cascata } from '../visual/movimento';
import { LevarAgenda } from './calendario/LevarAgenda';

const LETRAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const mudaMes = (mes: string, n: number) => {
  const [a, m] = mes.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1 + n, 1)).toISOString().slice(0, 7);
};

export const TabCalendario: React.FC = () => {
  const { store, abrirDia, novaProva } = useApp();
  const { todayStr: hoje, semestreConfig: semestre, materias, faltas, eventos } = store;
  const [mes, setMes] = useState(hoje.slice(0, 7));
  const [lista, setLista] = useState(false);
  const [levando, setLevando] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const toque = useRef<[number, number] | null>(null);

  const primeira = useRef(true);
  useLayoutEffect(() => {
    if (primeira.current) {
      primeira.current = false;
      return;
    }
    cascata(raiz.current);
  }, [lista]);

  const virar = (n: number) => {
    setMes((m) => mudaMes(m, n));
    requestAnimationFrame(() =>
      raiz.current?.querySelectorAll('h1,.mes,[data-itens]').forEach((e) =>
        anima(e, [{ opacity: 0, transform: `translateX(${n * 70}px)` }, { opacity: 1, transform: 'none' }], {
          duration: 440,
        })
      )
    );
  };

  const feriados = useMemo(() => new Map(semestre.feriados.map((f) => [f.data, f.nome])), [semestre]);
  const dias = useMemo(() => {
    const primeiro = `${mes}-01`;
    const antes = getDiaSemanaFromIso(primeiro);
    const total = numeroDoDia(addDaysIso(`${mudaMes(mes, 1)}-01`, -1));
    return faixaDeDias(addDaysIso(primeiro, -antes), Math.ceil((antes + total) / 7) * 7);
  }, [mes]);
  const nomeDaMateria = (id: string) => materias.find((m) => m.id === id)?.nome ?? '';
  const itens = [
    ...eventos.map((e) => ({ id: e.id, data: e.data, texto: tituloDoEvento(e), mais: detalheDoEvento(e) })),
    ...faltas.map((f) => ({
      id: f.id,
      data: f.data,
      texto: `${{ falta: 'Falta em', programada: 'Falta marcada em', sem_aula: 'Sem aula de' }[f.tipo]} ${nomeDaMateria(f.materiaId)}`,
      mais: '',
    })),
    ...semestre.feriados.map((f) => ({ id: f.data, data: f.data, texto: f.nome, mais: 'Feriado' })),
  ]
    .filter((i) => i.data.startsWith(mes))
    .sort((a, b) => a.data.localeCompare(b.data));
  const aSeguir = eventos
    .filter((e) => e.data >= hoje && e.tipo !== 'sem_aula')
    .sort((a, b) => a.data.localeCompare(b.data))
    .slice(0, 3);
  const nome = maiuscula(dataLonga(`${mes}-01`).split(' de ')[1]);
  const ano = mes.slice(0, 4);

  return (
    <div
      className="pag"
      ref={raiz}
      onTouchStart={(e) => (toque.current = [e.touches[0].clientX, e.touches[0].clientY])}
      onTouchEnd={(e) => {
        if (!toque.current || document.querySelector('dialog[open]')) return;
        const dx = e.changedTouches[0].clientX - toque.current[0];
        const dy = e.changedTouches[0].clientY - toque.current[1];
        if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) virar(dx < 0 ? 1 : -1);
      }}
    >
      <header>
        <h1 aria-live="polite">{ano === hoje.slice(0, 4) ? nome : `${nome} de ${ano}`}</h1>
        <div className="setas">
          {mes !== hoje.slice(0, 7) && (
            <button type="button" className="texto" onClick={() => {
                virar(hoje.slice(0, 7) > mes ? 1 : -1);
                setMes(hoje.slice(0, 7));
              }}>
              Hoje
            </button>
          )}
          <button type="button" className="redondo" aria-label="Mês anterior" onClick={() => virar(-1)}>
            <Icone nome="volta" />
          </button>
          <button type="button" className="redondo" aria-label="Próximo mês" onClick={() => virar(1)}>
            <Icone nome="vai" />
          </button>
        </div>
      </header>

      {lista ? (
        <div className="painel" data-itens>
          {itens.map((i) => (
            <button key={i.id} type="button" className="linha" onClick={() => abrirDia(i.data)}>
              <span>
                {i.texto}
                <span className="apoio">{[maiuscula(dataCurta(i.data)), i.mais].filter(Boolean).join(' · ')}</span>
              </span>
              <Icone nome="vai" />
            </button>
          ))}
          {itens.length === 0 && <p style={{ padding: '20px 0' }}>Nada marcado neste mês.</p>}
        </div>
      ) : (
        <div className="mes">
          {LETRAS.map((l, i) => (
            <span key={i} aria-hidden="true">
              {l}
            </span>
          ))}
          {dias.map((d) => {
            const provas = eventos.some((e) => e.data === d && e.tipo !== 'sem_aula');
            const regs = faltas.filter((f) => f.data === d);
            const gastos = regs.filter(gastaSaldo);
            const so = gastos.length > 0 && gastos.every((f) => f.tipo === 'programada');
            const rotulo = [
              dataLonga(d).split(', ')[1],
              feriados.has(d) && 'feriado',
              provas && 'prova ou entrega',
              gastos.length > 0 && (so ? 'falta marcada' : 'falta'),
            ].filter(Boolean);
            return (
              <button
                key={d}
                type="button"
                className={`dia ${d.startsWith(mes) ? '' : 'fora'} ${feriados.has(d) ? 'feriado' : ''} ${d === hoje ? 'hojeD' : ''}`}
                aria-label={rotulo.join(', ')}
                aria-current={d === hoje ? 'date' : undefined}
                onClick={() => abrirDia(d)}
              >
                {numeroDoDia(d)}
                <u>
                  {provas && <i />}
                  {gastos.length > 0 && <i className={`g ${so ? 'p' : ''}`} />}
                </u>
              </button>
            );
          })}
        </div>
      )}

      <div className="diaVisto" style={{ marginTop: 16 }}>
        <div className="seg" style={{ background: 'var(--folha)' }}>
          <button type="button" aria-pressed={!lista} onClick={() => setLista(false)}>
            Mês
          </button>
          <button type="button" aria-pressed={lista} onClick={() => setLista(true)}>
            Lista
          </button>
        </div>
        <button type="button" className="contorno" onClick={() => novaProva(hoje)}>
          Adicionar
        </button>
      </div>

      {!lista && (
        <>
          <h2 style={{ margin: '22px 0 8px' }}>A seguir</h2>
          <div className="painel">
            {aSeguir.map((e) => (
              <button key={e.id} type="button" className="linha" onClick={() => abrirDia(e.data)}>
                <span>
                  {tituloDoEvento(e)}
                  <span className="apoio">
                    {[dataRelativa(e.data, hoje), detalheDoEvento(e)].filter(Boolean).join(' · ')}
                  </span>
                </span>
                <Icone nome="vai" />
              </button>
            ))}
            {aSeguir.length === 0 && (
              <p className="apoio" style={{ padding: '14px 0' }}>
                Nenhuma prova ou entrega marcada.
              </p>
            )}
          </div>
        </>
      )}
      <button type="button" className="contorno inteiro" onClick={() => setLevando(true)}>
        Levar para a agenda do celular
      </button>
      {levando && <LevarAgenda onFechar={() => setLevando(false)} />}
    </div>
  );
};
