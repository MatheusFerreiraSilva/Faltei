import { HorarioAula, MateriaStats, UserMateria } from '../types/domain';

/** Campos que definem quanto se pode faltar em uma matéria. */
export type RegraFalta = Pick<
  UserMateria,
  | 'regraModo'
  | 'cargaHorariaTotal'
  | 'percentualLimite'
  | 'cotaIsoladaPorDia'
  | 'encontrosTotaisSemestre'
  | 'limiteFaltas'
  | 'horasSemanais'
>;

/** Semanas usadas pela universidade para converter carga em horas por semana (30h = 2h semanais). */
const SEMANAS_DE_REFERENCIA = 15;
export const MAX_LIMITE_FALTAS = 100;

function numero(n: number): string {
  return String(Math.round(n * 10) / 10).replace('.', ',');
}

/** "6h", "1 falta" ou "3 faltas". */
export function formatarSaldo(n: number, unidade: MateriaStats['unidade']): string {
  if (unidade === 'h') return `${numero(n)}h`;
  return `${numero(n)} ${n === 1 ? 'falta' : 'faltas'}`;
}

export function horasPorSemana(horarios: HorarioAula[]): number {
  return horarios.reduce((soma, h) => soma + h.horas, 0);
}

/** 25% dos dias de aula em 15 semanas, arredondado para baixo. Uma aula por semana dá 3 faltas. */
export function sugerirLimiteFaltas(horarios: HorarioAula[]): number {
  const diasPorSemana = Math.max(1, new Set(horarios.map((h) => h.diaSemana)).size);
  return Math.floor(diasPorSemana * SEMANAS_DE_REFERENCIA * 0.25);
}

export function descreverRegra(m: RegraFalta & Pick<UserMateria, 'horarios'>): string {
  if (m.regraModo === 'limite_fixo') {
    const vezes = m.limiteFaltas ?? 0;
    const semanais = m.horasSemanais ?? horasPorSemana(m.horarios);
    return `${numero(semanais)}h por semana, posso faltar ${vezes} ${vezes === 1 ? 'vez' : 'vezes'}`;
  }
  if (m.regraModo === 'por_encontros') {
    return `Posso faltar ${m.percentualLimite}% de ${m.encontrosTotaisSemestre || 30} aulas`;
  }
  const porDia = m.regraModo === 'diferente_por_dia' && m.cotaIsoladaPorDia;
  return `Posso faltar ${m.percentualLimite}% de ${numero(m.cargaHorariaTotal)}h${porDia ? ', contando cada dia separado' : ''}`;
}

/** Matéria de 2h por semana em que a porcentagem libera mais de 3 faltas: vale conferir. */
export function precisaConferirDuasHoras(m: RegraFalta & Pick<UserMateria, 'horarios'>): boolean {
  if (m.regraModo === 'limite_fixo' || horasPorSemana(m.horarios) !== 2) return false;
  const horasLivres =
    m.regraModo === 'por_encontros'
      ? Math.floor(((m.encontrosTotaisSemestre || 30) * m.percentualLimite) / 100) * 2
      : (m.cargaHorariaTotal * m.percentualLimite) / 100;
  return Math.floor(horasLivres / 2) > 3;
}

export function regraValida(r: RegraFalta): boolean {
  if (r.regraModo === 'limite_fixo') {
    return (
      Number.isInteger(r.limiteFaltas) &&
      r.limiteFaltas! >= 0 &&
      r.limiteFaltas! <= MAX_LIMITE_FALTAS &&
      (r.horasSemanais === undefined || (r.horasSemanais >= 0.5 && r.horasSemanais <= 60))
    );
  }
  const base = r.regraModo === 'por_encontros' ? r.encontrosTotaisSemestre || 0 : r.cargaHorariaTotal;
  return base >= 1 && base <= 1000 && r.percentualLimite >= 1 && r.percentualLimite <= 99;
}

/** Limpa os campos do modelo por número de faltas antes de gravar. */
export function sanitizarLimiteFixo(
  r: Pick<RegraFalta, 'limiteFaltas' | 'horasSemanais'>
): Pick<RegraFalta, 'limiteFaltas' | 'horasSemanais'> {
  const limite = Number(r.limiteFaltas);
  const horas = Number(r.horasSemanais);
  return {
    ...(r.limiteFaltas !== undefined && Number.isFinite(limite)
      ? { limiteFaltas: Math.max(0, Math.min(MAX_LIMITE_FALTAS, Math.floor(limite))) }
      : {}),
    ...(r.horasSemanais !== undefined && Number.isFinite(horas)
      ? { horasSemanais: Math.max(0.5, Math.min(60, horas)) }
      : {}),
  };
}
