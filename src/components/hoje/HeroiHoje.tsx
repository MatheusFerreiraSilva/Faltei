import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { numeroPt } from '../../utils/situacao';
import { Bicho, Humor } from '../../visual/bicho';
import { Icone } from '../../visual/Icone';
import { MascoteVivo, useLaco } from '../../visual/Mascote';
import { anima, gotas, parado, solta, tinge } from '../../visual/movimento';
import { Numero } from '../../visual/Numero';

export const corDoHumor = (h: Humor) => `var(--${h === 'sem_aula' ? 'folga' : h})`;

interface HeroiHojeProps {
  /** Matéria em foco. Trocar de matéria não solta gotas; mudar o saldo dela, sim. */
  materiaId: string | null;
  valor: number;
  numero: string;
  unidade?: string;
  frase: string;
  humor: Humor;
  /** Nível da água, de 0 a 1. */
  nivel: number;
  onAjustes: () => void;
}

/** Topo do Hoje: o saldo é a água onde o mascote boia. */
export const HeroiHoje: React.FC<HeroiHojeProps> = (p) => {
  const raiz = useRef<HTMLElement>(null);
  const saldo = useRef<HTMLDivElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const tras = useRef<SVGPathElement>(null);
  const frente = useRef<SVGPathElement>(null);
  const boia = useRef<HTMLDivElement>(null);
  const bicho = useRef<Bicho>(null);
  const largura = useRef(390);
  const f = useRef({ nivel: -30, v: 0, alvo: 130, agito: 1, rolou: 0 }).current;

  const desenha = useCallback(
    (t: number) => {
      const quieto = parado();
      const onda = (el: SVGPathElement | null, y: number, a: number, k: number, fase: number) => {
        const W = largura.current;
        let d = 'M0 240';
        for (let x = 0; x <= W + 16; x += 16)
          d += `L${x} ${(240 - y + Math.sin(x * k + fase) * a + Math.sin(x * k * 0.43 - fase * 0.7) * a * 0.6).toFixed(1)}`;
        el?.setAttribute('d', `${d}L${W + 32} 240Z`);
      };
      const a = 5 + f.agito * 9;
      onda(tras.current, f.nivel + 12, a, 0.016, t * 0.9);
      onda(frente.current, f.nivel, a, 0.013, -t * 1.2);
      const h = boia.current?.clientHeight || 187;
      const sobe = quieto ? 0 : Math.sin(t * 1.3) * 4;
      const gira = quieto ? 0 : Math.sin(t * 0.9) * 2 + f.agito * Math.sin(t * 9) * 5;
      if (boia.current)
        boia.current.style.transform = `translateY(${-(f.nivel - h * 0.21) + sobe}px) rotate(${gira}deg)`;
      const y = quieto ? 0 : Math.min(260, scrollY);
      if (y !== f.rolou && saldo.current) {
        f.rolou = y;
        saldo.current.style.transform = y ? `translateY(${y * 0.35}px)` : '';
        saldo.current.style.opacity = String(1 - y / 230);
      }
    },
    [f]
  );

  const quieto = useLaco((t, passos) => {
    if (scrollY > 400 || document.querySelector('dialog[open]:not(.gaveta)')) return;
    for (let i = 0; i < passos; i += 1) {
      bicho.current?.passo(1 / 240);
      f.v += ((f.alvo - f.nivel) * 60 - f.v * 9) / 240;
      f.nivel += f.v / 240;
      f.agito *= 0.993;
    }
    bicho.current?.quadro(t);
    desenha(t);
  });

  const ondeBate = useCallback((): [number, number] => {
    const b = boia.current!.getBoundingClientRect();
    return [b.x + b.width / 2, raiz.current!.getBoundingClientRect().bottom - f.nivel];
  }, [f]);

  useLayoutEffect(() => {
    const medir = () => {
      largura.current = raiz.current!.clientWidth;
      const largo = innerWidth >= 768;
      f.alvo = p.materiaId ? 40 + p.nivel * (largo ? 75 : 105) : largo ? 115 : 145;
      if (parado()) {
        f.nivel = f.alvo;
        f.agito = 0;
        desenha(0);
      }
    };
    medir();
    const olho = new ResizeObserver(medir);
    olho.observe(raiz.current!);
    return () => olho.disconnect();
  }, [desenha, f, p.materiaId, p.nivel, quieto]);

  useLayoutEffect(() => tinge(raiz.current, corDoHumor(p.humor)), [p.humor]);

  const antes = useRef({ id: p.materiaId, valor: p.valor });
  useEffect(() => {
    const { id, valor } = antes.current;
    antes.current = { id: p.materiaId, valor: p.valor };
    const dif = p.valor - valor;
    if (!p.materiaId || id !== p.materiaId || !dif) return;
    f.agito = 1.6;
    if (dif < 0) bicho.current?.reage();
    gotas(...ondeBate(), dif < 0 ? 16 : 9, dif < 0 ? 170 : 90);
    solta(titulo.current, `${dif < 0 ? '−' : '+'}${numeroPt(Math.abs(dif))}${p.unidade === 'h' ? 'h' : ''}`);
    if (!parado()) navigator.vibrate?.(12);
  }, [f, ondeBate, p.materiaId, p.unidade, p.valor]);

  useEffect(() => {
    const t = setTimeout(() => {
      bicho.current?.reage();
      if (!document.querySelector('dialog[open]')) gotas(...ondeBate(), 12, 130);
    }, 420);
    return () => clearTimeout(t);
  }, [ondeBate]);

  const frase = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    anima(frase.current, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], {
      duration: 420,
      delay: 60,
    });
  }, [p.frase]);

  return (
    <header
      className="heroi"
      ref={raiz}
      onClick={(e) => {
        const b = boia.current!.getBoundingClientRect();
        if (e.clientX < b.x || e.clientX > b.right || e.clientY < b.y) return;
        bicho.current?.reage();
        f.agito = 1.2;
        gotas(...ondeBate(), 10, 110);
      }}
    >
      <div className="topo">
        <b className="marca">
          Faltei<i>.</i>
        </b>
        <button type="button" className="redondo" aria-label="Ajustes" onClick={p.onAjustes}>
          <Icone nome="ajustes" />
        </button>
      </div>
      <div className="saldo" ref={saldo}>
        <Numero ref={titulo} texto={p.numero} unidade={p.unidade} />
        <p ref={frase}>{p.frase}</p>
      </div>
      <svg className="onda tras" aria-hidden="true">
        <path ref={tras} />
      </svg>
      <div className="boiaCaixa" ref={boia}>
        <MascoteVivo humor={p.humor} ref={bicho} externo />
      </div>
      <svg className="onda frente" aria-hidden="true">
        <path ref={frente} />
      </svg>
    </header>
  );
};
