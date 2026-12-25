import { LocalStateSnapshot } from './localState';

/**
 * Última situação da conta neste aparelho, só para a tela abrir na hora enquanto o
 * Firebase carrega. É apagada ao sair da conta.
 */
const CHAVE = 'faltei_copia_conta_v1';

export type CopiaConta = LocalStateSnapshot & { uid: string };

export function lerCopia(): CopiaConta | null {
  try {
    const copia = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    return copia?.uid && Array.isArray(copia.materias) && Array.isArray(copia.faltas) ? copia : null;
  } catch {
    return null;
  }
}

export function salvarCopia(copia: CopiaConta) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(copia));
  } catch {
    // Sem espaço no aparelho: a tela só abre um pouco mais devagar.
  }
}

export function apagarCopia() {
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    // Armazenamento bloqueado: não havia cópia.
  }
}
