import type { Situacao } from './situacao';

/** Cenas curtas com gatilho. Regras: docs/protocolos/13-cenas.md. */
export type Cena =
  | { tipo: 'critica' | 'limite'; situacao: Situacao; nome: string }
  | { tipo: 'grade'; nomes: string[] }
  | { tipo: 'novo'; semestre: string }
  | { tipo: 'fim'; semestre: string; dentro: number; total: number };
export type QuaisCenas = 'todas' | 'avisos' | 'nenhuma';

const PESO: Record<Cena['tipo'], number> = { grade: 1, novo: 2, fim: 2, critica: 3, limite: 4 };
const ler = (chave: string) => {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
};
const gravar = (chave: string, valor: string) => {
  try {
    localStorage.setItem(chave, valor);
    return true;
  } catch {
    return false;
  }
};

export const quaisCenas = (): QuaisCenas => {
  const v = ler('faltei_cenas');
  return v === 'avisos' || v === 'nenhuma' ? v : 'todas';
};
export const escolherCenas = (v: QuaisCenas) => void gravar('faltei_cenas', v);
export const comSom = () => ler('faltei_cenas_som') === 'sim';
export const escolherSom = (sim: boolean) => void gravar('faltei_cenas_som', sim ? 'sim' : 'nao');

const lista = (chave: string): string[] => {
  try {
    const v: unknown = JSON.parse(ler(chave) || '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
/** `true` só na primeira vez neste aparelho. Sem armazenamento, prefere não repetir. */
export function primeiraVez(chave: string): boolean {
  const vistas = lista('faltei_cenas_vistas');
  if (vistas.includes(chave)) return false;
  return gravar('faltei_cenas_vistas', JSON.stringify([...vistas, chave].slice(-120)));
}

/** Uma cena por abertura do app; só uma mais importante passa na frente. */
export function podeTocar(tipo: Cena['tipo'], quais: QuaisCenas, animado: boolean, jaTocou: number): boolean {
  const aviso = tipo === 'critica' || tipo === 'limite';
  if (quais === 'nenhuma' || (quais === 'avisos' && !aviso)) return false;
  // Sem animação, o aviso vira um quadro parado; as outras não dizem nada que a tela já não mostre.
  return (animado || aviso) && PESO[tipo] > jaTocou;
}

let tocou = 0;
let mostrar: ((c: Cena) => void) | null = null;
export const aoPedirCena = (f: ((c: Cena) => void) | null) => {
  mostrar = f;
};
/** A ação já está gravada quando a cena começa. `chave` impede repetir. Diz se a cena vai tocar. */
export function pedirCena(cena: Cena, chave: string, animado: boolean): boolean {
  if (!mostrar || !podeTocar(cena.tipo, quaisCenas(), animado, tocou)) return false;
  if (cena.tipo === 'critica' && lista('faltei_cena_critica').includes(chave.slice(8))) return false;
  if (!primeiraVez(chave)) return false;
  tocou = PESO[cena.tipo];
  mostrar(cena);
  return true;
}

/** Trocou de semestre desde a última vez neste aparelho? */
export function semestreNovo(id: string): boolean {
  const antes = ler('faltei_semestre');
  if (antes !== id) gravar('faltei_semestre', id);
  return Boolean(antes) && antes !== id;
}
