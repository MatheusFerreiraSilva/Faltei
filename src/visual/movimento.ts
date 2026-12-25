import { useSyncExternalStore } from 'react';

/** Animações: seguem o aparelho até a pessoa escolher em Ajustes. A escolha fica neste aparelho. */
const CHAVE = 'faltei_animacoes';
export type Animacoes = 'sim' | 'nao';

export const MOLA = 'cubic-bezier(.34,1.56,.64,1)';
export const ENTRA = 'cubic-bezier(.16,1,.3,1)';

const pedeCalma = window.matchMedia('(prefers-reduced-motion: reduce)');
const ouvintes = new Set<() => void>();

export function escolhaSalva(): Animacoes | null {
  try {
    const v = localStorage.getItem(CHAVE);
    return v === 'sim' || v === 'nao' ? v : null;
  } catch {
    return null;
  }
}

let escolha = escolhaSalva();
export const parado = () => (escolha ? escolha === 'nao' : pedeCalma.matches);

function aplicar() {
  document.documentElement.dataset.mov = parado() ? 'nao' : 'sim';
  ouvintes.forEach((f) => f());
}
aplicar();
pedeCalma.addEventListener('change', aplicar);

export function escolherAnimacoes(v: Animacoes) {
  escolha = v;
  try {
    localStorage.setItem(CHAVE, v);
  } catch {
    // Sem armazenamento, vale até fechar o app.
  }
  if (v === 'nao') {
    for (const a of document.getAnimations()) {
      try {
        a.finish();
      } catch {
        a.cancel();
      }
    }
  }
  aplicar();
}

const assinar = (f: () => void) => {
  ouvintes.add(f);
  return () => ouvintes.delete(f);
};
export const useParado = () => useSyncExternalStore(assinar, parado);
/** O aparelho pede menos movimento e a pessoa ainda não decidiu: vale perguntar uma vez. */
export const precisaPerguntar = () => !escolha && pedeCalma.matches;

export function anima(
  el: Element | null | undefined,
  quadros: Keyframe[],
  opcoes: KeyframeAnimationOptions
): Animation | null {
  if (!el || parado()) return null;
  return el.animate(quadros, { easing: ENTRA, fill: 'backwards', ...opcoes });
}

const ITENS =
  '.materia,.dia,.bl,.aula,.linha,.linhaCom,.marcar,.faixa button,.ontens button,.chips button,.dias button,.contorno,.cheio,.opcao,.regra,.tempo li,.campo';

/** Entrada em sequência dos itens de uma tela. */
export function cascata(raiz: Element | null) {
  if (!raiz || parado()) return;
  [...raiz.querySelectorAll(ITENS)].slice(0, 48).forEach((e, i) => {
    const celula = e.matches('.dia,.faixa button,.ontens button');
    const de = celula ? 'scale(.6)' : e.matches('.bl') ? 'translateY(40px) scale(.94)' : 'translateY(26px)';
    anima(e, [{ opacity: 0, transform: de }, { opacity: 1, transform: 'none' }], {
      duration: 460,
      delay: e.matches('.dia') ? 14 * ((i % 7) + Math.floor(i / 7) * 1.6) : 34 * Math.min(i, 12),
      easing: celula ? MOLA : ENTRA,
    });
  });
  raiz.querySelectorAll<HTMLElement>('.tanque i').forEach((e, i) => {
    const n = e.style.getPropertyValue('--n');
    anima(e, [{ transform: 'translateY(100%)' }, { transform: `translateY(calc(100% - ${n}))` }], {
      duration: 900,
      delay: 160 + i * 60,
      easing: MOLA,
    });
  });
}

/** Gotas que saltam de um ponto da tela. */
export function gotas(x: number, y: number, n: number, sobe = 150) {
  if (parado()) return;
  for (let i = 0; i < n; i += 1) {
    const g = document.createElement('i');
    const lado = (i / (n - 1) - 0.5) * 2;
    const k = 7 + Math.random() * 11;
    const dx = lado * (50 + Math.random() * 70);
    const dy = sobe * (0.5 + Math.random() * 0.6);
    g.className = 'gota';
    g.style.cssText = `left:${x}px;top:${y}px;width:${k}px;height:${k}px`;
    document.body.append(g);
    g.animate(
      [
        { transform: 'translate(0,0) scale(.4)', easing: 'cubic-bezier(.2,.8,.4,1)' },
        { transform: `translate(${dx * 0.6}px,${-dy}px) scale(1.1)`, offset: 0.42, easing: 'cubic-bezier(.6,0,.9,.5)' },
        { transform: `translate(${dx}px,40px) scale(.5)` },
      ],
      { duration: 820 + Math.random() * 260 }
    ).onfinish = () => g.remove();
  }
}

/** "−4h" que cai na água, ou "+4h" que volta para o saldo. */
export function solta(numero: Element | null, texto: string) {
  if (!numero || parado()) return;
  const topo = numero.getBoundingClientRect();
  const fim = (numero.lastElementChild || numero).getBoundingClientRect();
  const e = document.createElement('b');
  e.className = 'solta num';
  e.textContent = texto;
  e.style.cssText = `left:${fim.right + 8}px;top:${topo.top + 6}px`;
  document.body.append(e);
  e.animate(
    texto[0] === '−'
      ? [
          { opacity: 0, transform: 'translateY(-20px) scale(.7)' },
          { opacity: 1, transform: 'none', offset: 0.25 },
          { opacity: 1, transform: 'translateY(10px)', offset: 0.6 },
          { opacity: 0, transform: 'translate(24px,130px) rotate(14deg)' },
        ]
      : [
          { opacity: 0, transform: 'translateY(110px)' },
          { opacity: 1, offset: 0.5 },
          { opacity: 0, transform: 'translateY(-16px)' },
        ],
    { duration: 1000, easing: 'ease-in-out' }
  ).onfinish = () => e.remove();
}

/** A cor nova cobre a antiga a partir do mascote. */
export function tinge(el: HTMLElement | null, cor: string) {
  if (!el || el.dataset.c === cor) return;
  const primeira = !el.dataset.c;
  el.dataset.c = cor;
  el.querySelectorAll('.tinta').forEach((x) => x.remove());
  if (primeira || parado()) {
    el.style.setProperty('--cor', cor);
    return;
  }
  const s = document.createElement('span');
  s.className = 'tinta';
  s.style.background = cor;
  el.prepend(s);
  s.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], {
    duration: 720,
    easing: 'cubic-bezier(.5,0,.2,1)',
  }).onfinish = () => {
    if (el.dataset.c === cor) el.style.setProperty('--cor', cor);
    s.remove();
  };
}
