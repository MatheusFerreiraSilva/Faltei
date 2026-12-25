import { addDaysIso, getDiaSemanaFromIso, parseIsoUtc } from './attendance';

export const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
export const maiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const diaCurto = (iso: string) => DIAS[getDiaSemanaFromIso(iso)].slice(0, 3);
export const numeroDoDia = (iso: string) => Number(iso.slice(8));
/** "qua, 18/11" */
export const dataCurta = (iso: string) => `${diaCurto(iso)}, ${numeroDoDia(iso)}/${iso.slice(5, 7)}`;
/** "quarta-feira, 18 de novembro" */
export const dataLonga = (iso: string) =>
  new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
    parseIsoUtc(iso)
  );
export function dataRelativa(iso: string, hoje: string): string {
  if (iso === hoje) return 'Hoje';
  if (iso === addDaysIso(hoje, 1)) return 'Amanhã';
  if (iso === addDaysIso(hoje, -1)) return 'Ontem';
  return maiuscula(dataCurta(iso));
}
/** "08:00" vira "8h" e "15:30" vira "15h30". */
export function hora(hhmm: string): string {
  const [h, m] = hhmm.split(':');
  return `${Number(h)}h${m === '00' ? '' : m}`;
}
/** Segunda-feira da semana de `iso`. */
export const segundaDe = (iso: string) => addDaysIso(iso, -((getDiaSemanaFromIso(iso) + 6) % 7));
export const faixaDeDias = (inicio: string, n: number) => Array.from({ length: n }, (_, i) => addDaysIso(inicio, i));
