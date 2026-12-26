import { Planejamento, UserMateria } from '../types/domain';
import { sanitizarLimiteFixo } from './regra';
import type { Relato } from './relatos';

/**
 * O que o servidor recusou por permissão (regras do banco ainda antigas, por exemplo) fica aqui, no
 * aparelho, por conta. O app usa como se estivesse salvo e tenta enviar de novo a cada abertura.
 */
export interface Reserva {
  /** `base` é a versão do servidor que a pessoa via: se ele tiver uma mais nova, ela vale. */
  plano?: { dados: Planejamento; base: number };
  regras?: Record<string, Partial<UserMateria>>;
  relatos?: Relato[];
}
const chave = (uid: string) => `faltei_reserva_${uid}`;

export function lerReserva(uid: string): Reserva {
  try {
    const r: unknown = JSON.parse(localStorage.getItem(chave(uid)) ?? '{}');
    return r && typeof r === 'object' ? (r as Reserva) : {};
  } catch {
    return {};
  }
}
export function mudarReserva(uid: string, parte: Partial<Reserva>) {
  try {
    const nova = { ...lerReserva(uid), ...parte };
    const vazia = !nova.plano && !nova.relatos?.length && Object.keys(nova.regras ?? {}).length === 0;
    if (vazia) localStorage.removeItem(chave(uid));
    else localStorage.setItem(chave(uid), JSON.stringify(nova));
  } catch {
    // Armazenamento bloqueado: a mudança vale até fechar o app.
  }
}

const CAMPOS = [
  'regraModo',
  'cargaHorariaTotal',
  'percentualLimite',
  'cotaIsoladaPorDia',
  'encontrosTotaisSemestre',
  'limiteFaltas',
  'horasSemanais',
] as const;
/** Só o que define o limite: é a parte da matéria que uma regra antiga do banco recusa. */
export function soRegra(m: Partial<UserMateria>): Partial<UserMateria> {
  const r = Object.fromEntries(CAMPOS.filter((c) => m[c] !== undefined).map((c) => [c, m[c]]));
  return { ...r, ...sanitizarLimiteFixo(m) };
}
export const comRegras = (materias: UserMateria[], regras: Reserva['regras']): UserMateria[] =>
  materias.map((m) => (regras?.[m.id] ? { ...m, ...regras[m.id] } : m));

/** A mesma matéria, do jeito que as regras antigas aceitam. A regra escolhida fica na reserva. */
export function versaoAntiga(m: UserMateria): UserMateria {
  const { limiteFaltas: _l, horasSemanais: _h, ...resto } = m;
  return { ...resto, regraModo: m.regraModo === 'limite_fixo' ? 'horas_totais' : m.regraModo };
}
export const usaNovidade = (m: UserMateria) =>
  m.regraModo === 'limite_fixo' || m.limiteFaltas !== undefined || m.horasSemanais !== undefined;

export const recusado = (causa: unknown) => (causa as { code?: string } | null)?.code === 'permission-denied';
export const emMs = (v: unknown): number =>
  typeof (v as { toMillis?: unknown } | null)?.toMillis === 'function' ? (v as { toMillis: () => number }).toMillis() : 0;
