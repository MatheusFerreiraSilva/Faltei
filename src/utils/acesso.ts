/** Quem entra: conta da UNIRIO confirmada. A garantia de verdade está em `firestore.rules`. */
export const DOMINIO = 'edu.unirio.br';
export const ehUnirio = (email: string | null | undefined) => /^[^@\s]+@edu\.unirio\.br$/i.test((email ?? '').trim());

/** Mudou o texto de forma importante? Troque a versão: o app pede o aceite de novo. */
export const VERSAO_TERMOS = '2026-12-25';

/** Endereço só do app para dúvidas e pedidos sobre dados. Falta o dono criar (docs/juridico). */
export const CONTATO: string | null = null;

export type Bloqueio = 'dominio' | 'confirmar' | 'termos' | null;
export function bloqueioDaConta(c: {
  email: string | null;
  confirmado: boolean;
  admin: boolean;
  aceitou: boolean;
}): Bloqueio {
  if (!c.admin && !ehUnirio(c.email)) return 'dominio';
  if (!c.confirmado) return 'confirmar';
  return c.aceitou ? null : 'termos';
}

const CHAVE = 'faltei_termos_v1';
export function aceitouAqui(uid: string): boolean {
  try {
    return localStorage.getItem(CHAVE) === `${VERSAO_TERMOS}:${uid}`;
  } catch {
    return false;
  }
}
export function guardarAceite(uid: string) {
  try {
    localStorage.setItem(CHAVE, `${VERSAO_TERMOS}:${uid}`);
  } catch {
    // Sem armazenamento, o registro fica só na conta.
  }
}
