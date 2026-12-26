const CHAVE = 'faltei_sem_conta';

/** Quem escolheu usar sem conta volta direto para as suas matérias, em vez da tela de entrada. */
export function usaSemConta(temDadosLocais: () => boolean): boolean {
  try {
    const v = localStorage.getItem(CHAVE);
    // Sem resposta gravada: aparelho de antes desta versão. Se há matérias guardadas, a pessoa já usava assim.
    return v ? v === 'sim' : temDadosLocais();
  } catch {
    return false;
  }
}
export function lembrarSemConta(sim: boolean) {
  try {
    localStorage.setItem(CHAVE, sim ? 'sim' : 'nao');
  } catch {
    // Sem armazenamento, a tela de entrada aparece de novo.
  }
}
