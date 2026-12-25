const CHAVE = 'faltei_instalar';

/** No celular e no tablet, o convite para instalar vem antes do app. No computador, instalar é opcional. */
export function pedeInstalacao(): boolean {
  try {
    return window.matchMedia('(pointer: coarse)').matches && localStorage.getItem(CHAVE) !== 'navegador';
  } catch {
    return false;
  }
}

export function continuarNoNavegador() {
  try {
    localStorage.setItem(CHAVE, 'navegador');
  } catch {
    // Sem armazenamento, o convite volta na próxima visita.
  }
}
