import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { detalheDoEvento, ResumoSemana, tituloDoEvento } from '../../utils/aulas';
import { dataCurta, diaCurto, maiuscula } from '../../utils/datas';
import { numeroPt, situacao } from '../../utils/situacao';
import { Bicho, Humor } from '../../visual/bicho';
import { Icone } from '../../visual/Icone';
import { Janela } from '../../visual/Janela';
import { MascoteVivo } from '../../visual/Mascote';
import { anima, MOLA, parado, tinge } from '../../visual/movimento';
import { corDoHumor } from '../hoje/HeroiHoje';

interface Capitulo {
  parte: string;
  humor: Humor;
  cor: Humor;
  mar: number;
  titulo: string;
  texto: string;
  corpo: React.ReactNode;
}
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const FALADO = { falta: 'falta', programada: 'falta marcada', livre: 'sem aula', nada: 'sem falta' };

function montar(r: ResumoSemana): Capitulo[] {
  const apertada = r.apertadas[0] && situacao(r.apertadas[0]);
  const { eventos, feriados, aulas, acabou } = r.proxima;
  return [
    {
      parte: 'Nesta semana',
      humor: r.faltas ? 'folga' : 'sem_aula',
      cor: 'programado',
      mar: 34,
      titulo: r.faltas ? plural(r.faltas, 'falta', 'faltas') : 'Nenhuma falta',
      texto: r.faltas ? `${numeroPt(r.horas)}h de aula nesta semana.` : 'Seu saldo continua como estava.',
      corpo: (
        <ul className="gotasS">
          {r.dias.map((d) => (
            <li key={d.data} className={{ falta: 'fa', programada: 'pr', livre: 'va', nada: '' }[d.marca]}>
              <i>{d.faltas > 1 ? d.faltas : ''}</i>
              {diaCurto(d.data)}
              <span className="so">{FALADO[d.marca]}</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      parte: 'Seu saldo',
      humor: apertada?.humor ?? 'folga',
      cor: apertada?.humor ?? 'folga',
      mar: 13 + (apertada?.fracao ?? 1) * 7,
      titulo: r.tudoTranquilo ? 'Tudo tranquilo' : 'Olho nesta',
      texto: apertada ? `${r.apertadas[0].materia.nome}: ${apertada.frase.charAt(0).toLowerCase()}${apertada.frase.slice(1)}.` : '',
      corpo: (
        <ul className="colunas">
          {r.apertadas.map((s) => {
            const c = situacao(s);
            return (
              <li key={s.materia.id}>
                <b className="num">{c.unidade === 'h' ? c.texto : `${c.numero}×`}</b>
                <span className={`tanque tq-${c.estado}`}>
                  <i style={{ '--n': `${c.fracao * 94}%` } as React.CSSProperties} />
                </span>
                <span>{s.materia.nome}</span>
              </li>
            );
          })}
        </ul>
      ),
    },
    {
      parte: 'Semana que vem',
      humor: eventos.length ? 'atencao' : 'sem_aula',
      cor: 'folga',
      mar: 34,
      titulo: acabou
        ? 'Fim de semestre'
        : eventos.length
          ? plural(eventos.length, 'data importante', 'datas importantes')
          : 'Semana livre de provas',
      texto: acabou ? 'Não há mais aulas.' : `${plural(aulas, 'aula', 'aulas')} na semana que vem.`,
      corpo: (
        <ul className="lista">
          {[
            ...eventos.map((e) => ({ id: e.id, nome: tituloDoEvento(e), data: e.data, mais: detalheDoEvento(e) })),
            ...feriados.map((f) => ({ id: f.data, nome: f.nome, data: f.data, mais: '' })),
          ]
            .slice(0, 3)
            .map((x) => (
              <li key={x.id}>
                <b>{x.nome}</b>
                <span>{maiuscula(dataCurta(x.data))}</span>
              </li>
            ))}
        </ul>
      ),
    },
  ];
}

const ResumoDaSemana: React.FC<{ resumo: ResumoSemana; onFechar: () => void }> = ({ resumo, onFechar }) => {
  const [{ n, dir }, setPasso] = useState({ n: 0, dir: 1 });
  const janela = useRef<HTMLDialogElement>(null);
  const bicho = useRef<Bicho>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const capitulos = montar(resumo);
  const c = capitulos[n];
  const vai = useCallback(
    (d: number) => setPasso((p) => (p.n + d < 0 || p.n + d > 2 ? p : { n: p.n + d, dir: d })),
    []
  );

  useLayoutEffect(() => {
    anima(janela.current, [{ clipPath: 'circle(0 at 50% 80%)' }, { clipPath: 'circle(120% at 50% 80%)' }], {
      duration: 640,
    });
  }, []);
  useLayoutEffect(() => {
    const x = janela.current!;
    tinge(x, corDoHumor(c.cor));
    bicho.current?.reage(3);
    titulo.current?.focus({ preventScroll: true });
    const todos = (s: string) => [...x.querySelectorAll<HTMLElement>(s)];
    todos('.cap>p,.cap>h2').forEach((e, i) =>
      anima(e, [{ opacity: 0, transform: `translateX(${dir * 70}px)`, filter: 'blur(8px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 560, delay: i * 70 })
    );
    todos('.gotasS i').forEach((e, i) =>
      anima(e, [{ opacity: 0, transform: 'translateY(-160px) rotate(-45deg) scale(.7)' }, { opacity: 1, transform: 'rotate(-45deg)' }], { duration: 700, delay: 200 + i * 80, easing: MOLA })
    );
    todos('.tanque i').forEach((e, i) =>
      anima(e, [{ transform: 'translateY(100%)' }, { transform: `translateY(calc(100% - ${e.style.getPropertyValue('--n')}))` }], { duration: 1100, delay: 250 + i * 130, easing: MOLA })
    );
    todos('.lista li,.colunas li>b').forEach((e, i) =>
      anima(e, [{ opacity: 0, transform: 'translateY(40px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: 240 + i * 90, easing: MOLA })
    );
  }, [n, dir]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'ArrowRight') vai(1);
      if (e.key === 'ArrowLeft') vai(-1);
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [vai]);

  const saindo = useRef(false);
  const fechar = () => {
    if (saindo.current) return;
    saindo.current = true;
    if (parado()) return onFechar();
    janela.current!.animate(
      [{ transform: 'none', opacity: 1 }, { transform: 'translateY(60px) scale(.96)', opacity: 0 }],
      { duration: 220, easing: 'ease-in', fill: 'forwards' }
    ).onfinish = onFechar;
  };
  const toque = useRef<number | null>(null);

  return (
    <Janela classe="resumo" rotulo="Resumo da semana" onFechar={fechar} ref={janela}>
      <div
        style={{ display: 'contents' }}
        onTouchStart={(e) => (toque.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          const d = e.changedTouches[0].clientX - (toque.current ?? 0);
          if (Math.abs(d) > 50) vai(d < 0 ? 1 : -1);
        }}
      >
        <div className="prog" role="img" aria-label={`Parte ${n + 1} de 3`}>
          {capitulos.map((x, i) => (
            <i key={x.parte} className={i <= n ? 'on' : ''} />
          ))}
        </div>
        <button type="button" className="redondo" aria-label="Fechar resumo" onClick={fechar}>
          <Icone nome="fecha" />
        </button>
        <div className="cap" key={n}>
          <p>{c.parte}</p>
          <h2 tabIndex={-1} ref={titulo} data-foco>
            {c.titulo}
          </h2>
          <p>{c.texto}</p>
          {c.corpo}
        </div>
        <div style={{ display: 'contents', '--mar': c.mar } as React.CSSProperties}>
          <span className="mar" />
          <MascoteVivo humor={c.humor} ref={bicho} />
          <span className="mar frente" />
        </div>
        <footer>
          {n > 0 && (
            <button type="button" className="claro" onClick={() => vai(-1)}>
              Voltar
            </button>
          )}
          <button type="button" className="claro principal" onClick={() => (n < 2 ? vai(1) : fechar())}>
            {n < 2 ? 'Próximo' : 'Fechar'}
          </button>
        </footer>
      </div>
    </Janela>
  );
};
export default ResumoDaSemana;
