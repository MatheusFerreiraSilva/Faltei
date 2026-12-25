import { SemestreConfig, UserEvento, UserFalta, UserMateria } from '../types/domain';
import { addDaysIso, getDiaSemanaFromIso, getMateriaBlocos } from './attendance';
import { detalheDoEvento, tituloDoEvento } from './aulas';

const limpo = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
/** O formato pede linhas de até 75 bytes; a continuação começa com espaço. */
function dobrar(linha: string): string {
  const partes: string[] = [];
  let atual = '';
  let bytes = 0;
  for (const c of linha) {
    const n = new TextEncoder().encode(c).length;
    if (bytes + n > 73) {
      partes.push(atual);
      atual = '';
      bytes = 0;
    }
    atual += c;
    bytes += n;
  }
  return [...partes, atual].join('\r\n ');
}
const dia = (iso: string) => iso.replace(/-/g, '');
const quando = (iso: string, hhmm: string) => `${dia(iso)}T${hhmm.replace(':', '')}00`;
const SP = ';TZID=America/Sao_Paulo';
const aviso = (gatilho: string, texto: string) => [
  'BEGIN:VALARM',
  'ACTION:DISPLAY',
  `DESCRIPTION:${limpo(texto)}`,
  `TRIGGER:${gatilho}`,
  'END:VALARM',
];
const maisUmaHora = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h >= 23 ? '23:59' : `${String(h + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export interface AgendaParams {
  semestre: SemestreConfig;
  materias: UserMateria[];
  faltas: UserFalta[];
  eventos: UserEvento[];
  provas: boolean;
  aulas: boolean;
  avisar: boolean;
  agora: Date;
}

/** Arquivo de agenda (.ics). O mesmo item mantém o mesmo UID: importar de novo atualiza em vez de repetir. */
export function gerarAgenda(p: AgendaParams): { texto: string; total: number } {
  const carimbo = p.agora.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const itens: string[][] = [];
  const item = (uid: string, linhas: string[]) =>
    itens.push(['BEGIN:VEVENT', `UID:${uid}@faltei`, `DTSTAMP:${carimbo}`, ...linhas, 'END:VEVENT']);

  if (p.provas)
    for (const e of p.eventos) {
      if (e.tipo === 'sem_aula') continue;
      const titulo = tituloDoEvento(e);
      const detalhe = detalheDoEvento(e);
      const hhmm = e.horario?.match(/^([01]\d|2[0-3]):[0-5]\d/)?.[0];
      item(e.id, [
        ...(hhmm
          ? [`DTSTART${SP}:${quando(e.data, hhmm)}`, `DTEND${SP}:${quando(e.data, maisUmaHora(hhmm))}`]
          : [`DTSTART;VALUE=DATE:${dia(e.data)}`, `DTEND;VALUE=DATE:${dia(addDaysIso(e.data, 1))}`]),
        `SUMMARY:${limpo(titulo)}`,
        ...(detalhe ? [`DESCRIPTION:${limpo(detalhe)}`] : []),
        // Véspera: 24 h antes da hora marcada, ou às 18h quando é o dia todo.
        ...(p.avisar ? aviso(hhmm ? '-P1D' : '-PT6H', `Amanhã: ${titulo}`) : []),
      ]);
    }

  if (p.aulas)
    for (const m of p.materias)
      getMateriaBlocos(m).forEach((b, i) => {
        let primeira = p.semestre.dataInicio;
        while (getDiaSemanaFromIso(primeira) !== b.diaSemana) primeira = addDaysIso(primeira, 1);
        if (primeira > p.semestre.dataFim) return;
        const semAula = new Set(
          [
            ...p.semestre.feriados.map((f) => f.data),
            ...p.faltas
              .filter((f) => f.materiaId === m.id && f.tipo === 'sem_aula' && (!f.blocoId || f.blocoId === b.id))
              .map((f) => f.data),
          ].filter((d) => d >= primeira && d <= p.semestre.dataFim && getDiaSemanaFromIso(d) === b.diaSemana)
        );
        item(`${m.id}-${b.diaSemana}-${i}`, [
          `DTSTART${SP}:${quando(primeira, b.horarioInicio)}`,
          `DTEND${SP}:${quando(primeira, b.horarioFim)}`,
          // Fim do último dia em Brasília, escrito em UTC como o formato exige.
          `RRULE:FREQ=WEEKLY;UNTIL=${dia(addDaysIso(p.semestre.dataFim, 1))}T025959Z`,
          ...[...semAula].sort().map((d) => `EXDATE${SP}:${quando(d, b.horarioInicio)}`),
          `SUMMARY:${limpo(m.nome)}`,
          ...(b.local || m.local ? [`LOCATION:${limpo(b.local || m.local || '')}`] : []),
          ...(p.avisar ? aviso('-PT30M', m.nome) : []),
        ]);
      });

  const texto = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Faltei//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Faltei',
    'BEGIN:VTIMEZONE',
    'TZID:America/Sao_Paulo',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:-0300',
    'TZOFFSETTO:-0300',
    'TZNAME:-03',
    'END:STANDARD',
    'END:VTIMEZONE',
    ...itens.flat(),
    'END:VCALENDAR',
  ]
    .map(dobrar)
    .join('\r\n');
  return { texto: `${texto}\r\n`, total: itens.length };
}
