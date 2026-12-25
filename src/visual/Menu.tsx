import React, { useLayoutEffect, useRef } from 'react';
import { Icone } from './Icone';
import { ENTRA, parado } from './movimento';

export type TabKey = 'hoje' | 'calendario' | 'materias' | 'simulador' | 'grade';
export const ABAS: Array<[TabKey, string]> = [
  ['hoje', 'Hoje'],
  ['calendario', 'Calendário'],
  ['materias', 'Matérias'],
  ['simulador', 'Simulador'],
  ['grade', 'Grade'],
];

/** Barra no celular, trilho no tablet e no computador. A bolha estica ao trocar de aba. */
export const Menu: React.FC<{ aba: TabKey; onIr: (aba: TabKey) => void }> = ({ aba, onIr }) => {
  const nav = useRef<HTMLElement>(null);
  const bolha = useRef<HTMLSpanElement>(null);
  const antes = useRef<number | null>(null);

  useLayoutEffect(() => {
    const b = bolha.current!;
    const lugar = () => {
      const alvo = nav.current!.querySelector<HTMLElement>('[aria-current]')!;
      const lateral = innerWidth >= 768;
      return { eixo: lateral ? 'Y' : 'X', p: lateral ? alvo.offsetTop - b.offsetTop : alvo.offsetLeft - b.offsetLeft };
    };
    const { eixo, p } = lugar();
    const de = antes.current;
    b.style.transform = `translate${eixo}(${p}px)`;
    if (de !== null && de !== p && !parado()) {
      b.animate(
        [
          { transform: `translate${eixo}(${de}px) scale(1)` },
          {
            transform: `translate${eixo}(${(de + p) / 2}px) ${eixo === 'Y' ? 'scale(.86,1.2)' : 'scale(1.25,.8)'}`,
            offset: 0.4,
          },
          { transform: `translate${eixo}(${p}px) scale(1)` },
        ],
        { duration: 420, easing: ENTRA }
      );
    }
    antes.current = p;
    const ajusta = () => {
      const l = lugar();
      b.style.transform = `translate${l.eixo}(${l.p}px)`;
      antes.current = l.p;
    };
    const olho = new ResizeObserver(ajusta);
    olho.observe(nav.current!);
    return () => olho.disconnect();
  }, [aba]);

  return (
    <nav className="menu" aria-label="Principal" ref={nav}>
      <b className="marca" aria-hidden="true">
        F<span>altei</span>
        <i>.</i>
      </b>
      <span className="bolha" ref={bolha} />
      {ABAS.map(([k, nome]) => (
        <button key={k} type="button" aria-current={aba === k ? 'page' : undefined} onClick={() => onIr(k)}>
          <Icone nome={k} />
          <span>{nome}</span>
        </button>
      ))}
    </nav>
  );
};
