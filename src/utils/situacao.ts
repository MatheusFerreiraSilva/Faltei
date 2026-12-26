import type { Humor } from '../visual/bicho';
import { MateriaStats, UserMateria } from '../types/domain';
import { getWeekdayBlockLoads } from './attendance';

export type Estado = 'folga' | 'atencao' | 'critico' | 'limite' | 'passou';

/** O saldo de uma matéria pronto para a tela. Não calcula nada: só traduz `MateriaStats`. */
export interface Situacao {
  estado: Estado;
  humor: Humor;
  /** "8", "7,5" ou "−2". */
  numero: string;
  unidade: 'h' | 'falta' | 'faltas';
  /** "8h" ou "3 faltas". */
  texto: string;
  frase: string;
  /** Fração do limite que ainda sobra, de 0 a 1: é o nível da água. */
  fracao: number;
}

export const numeroPt = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

function frasear(s: MateriaStats, estado: Estado): string {
  const porDia = s.materia.regraModo === 'diferente_por_dia' && s.materia.cotaIsoladaPorDia;
  const aulas = s.encontrosRestantesCota;
  if (estado === 'passou')
    return s.excedidoPor > 0
      ? 'Acima do limite. Fale com o professor ou a secretaria'
      : 'Passou do limite em um dos dias';
  if (estado === 'limite') return 'Não dá mais para faltar';
  if (aulas === 0) return porDia ? 'Um dos dias já não aceita falta' : 'Não cabe mais uma aula inteira';
  const quantas = `${aulas}\u00a0${aulas === 1 ? 'aula' : 'aulas'}`;
  if (porDia) return `Dá para faltar mais ${quantas} de cada dia`;
  const cargas = new Set(getWeekdayBlockLoads(s.materia).map((d) => d.totalHoras));
  if (s.unidade === 'h' && cargas.size > 1) return `Dá para faltar até mais ${quantas}, das mais curtas`;
  return aulas === 1 ? 'Só dá para faltar mais 1\u00a0aula' : `Dá para faltar mais ${quantas}`;
}

/** Depois da última aula não existe mais "dá para faltar". */
export function fraseFinal(s: MateriaStats): string {
  const { estado, texto } = situacao(s);
  if (estado === 'passou') return s.excedidoPor > 0 ? 'Terminou acima do limite' : 'Passou do limite em um dos dias';
  return estado === 'limite' ? 'Terminou no limite, sem passar' : `Terminou dentro do limite, com ${texto} de sobra`;
}

export function situacao(s: MateriaStats): Situacao {
  const estado: Estado =
    s.status === 'ESTOURADO'
      ? 'passou'
      : s.restanteLivre === 0
        ? 'limite'
        : s.status === 'CRÍTICO'
          ? 'critico'
          : s.status === 'ATENÇÃO'
            ? 'atencao'
            : 'folga';
  const valor = s.excedidoPor > 0 ? s.excedidoPor : s.restanteLivre;
  const numero = `${s.excedidoPor > 0 ? '−' : ''}${numeroPt(valor)}`;
  const unidade = s.unidade === 'h' ? 'h' : valor === 1 ? 'falta' : 'faltas';
  return {
    estado,
    humor: estado === 'folga' ? 'folga' : estado === 'atencao' ? 'atencao' : 'critico',
    numero,
    unidade,
    texto: unidade === 'h' ? `${numero}h` : `${numero} ${unidade}`,
    frase: frasear(s, estado),
    fracao: Math.max(0, Math.min(1, 1 - s.percentualConsumido / 100)),
  };
}

/** Menor sobra primeiro: é o que pede atenção. */
export const porUrgencia = (lista: MateriaStats[]) =>
  [...lista].sort((a, b) => situacao(a).fracao - situacao(b).fracao || a.materia.nome.localeCompare(b.materia.nome));

export const semRisco = (s: MateriaStats) => situacao(s).estado === 'folga';

export const horasDoDia = (m: UserMateria, dia: number) =>
  getWeekdayBlockLoads(m).find((d) => d.diaSemana === dia)?.totalHoras ?? 0;
