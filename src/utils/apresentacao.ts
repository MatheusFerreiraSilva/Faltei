const CHAVE = 'faltei_apresentacao';
export function jaViuApresentacao(): boolean {
  try {
    return localStorage.getItem(CHAVE) === 'vista';
  } catch {
    return true;
  }
}
export function marcarVista() {
  try {
    localStorage.setItem(CHAVE, 'vista');
  } catch {
    // Sem armazenamento, ela só tocará de novo na próxima vez.
  }
}
