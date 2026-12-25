import { MateriaStats, SemestreConfig, UserEvento, UserEventoTipo, UserFalta, UserMateria } from '../types/domain';
import { addDaysIso, getDiaSemanaFromIso, getEffectiveFaltaHoras, getMateriaBlocos } from './attendance';
import { faixaDeDias, hora, segundaDe } from './datas';
import { diaSemAula } from './semestre';
import { porUrgencia, semRisco } from './situacao';

export interface AulaDoDia {
  materia: UserMateria;
  inicio: string;
  fim: string;
  /** "8h às 12h", com um trecho por turno. */
  blocos: Array<{ inicio: string; fim: string }>;
  horas: number;
  local: string;
}

/** Aulas de uma data, em ordem de horário. Vazio em feriado, domingo e fora do semestre. */
export function aulasDoDia(materias: UserMateria[], semestre: SemestreConfig, iso: string): AulaDoDia[] {
  if (diaSemAula(iso, semestre)) return [];
  const dia = getDiaSemanaFromIso(iso);
  return materias
    .flatMap((materia) => {
      const blocos = getMateriaBlocos(materia)
        .filter((b) => b.diaSemana === dia)
        .sort((a, b) => a.horarioInicio.localeCompare(b.horarioInicio));
      if (blocos.length === 0) return [];
      return {
        materia,
        inicio: blocos[0].horarioInicio,
        fim: blocos[blocos.length - 1].horarioFim,
        blocos: blocos.map((b) => ({ inicio: b.horarioInicio, fim: b.horarioFim })),
        horas: blocos.reduce((soma, b) => soma + b.horas, 0),
        local: blocos[0].local || materia.local || '',
      };
    })
    .sort((a, b) => a.inicio.localeCompare(b.inicio) || a.materia.nome.localeCompare(b.materia.nome));
}

export const registrosDe = (faltas: UserFalta[], materiaId: string, iso: string) =>
  faltas.filter((f) => f.materiaId === materiaId && f.data === iso);
export const gastaSaldo = (f: UserFalta) => f.tipo !== 'sem_aula';

export type MarcaDoDia = 'falta' | 'programada' | 'livre' | 'nada';
export function marcaDoDia(faltas: UserFalta[], aulas: number, iso: string): MarcaDoDia {
  const doDia = faltas.filter((f) => f.data === iso && gastaSaldo(f));
  if (doDia.some((f) => f.tipo === 'falta')) return 'falta';
  if (doDia.length > 0) return 'programada';
  return aulas === 0 ? 'livre' : 'nada';
}

export interface ResumoSemana {
  dias: Array<{ data: string; faltas: number; marca: MarcaDoDia }>;
  faltas: number;
  horas: number;
  /** As três matérias com menos saldo. */
  apertadas: MateriaStats[];
  tudoTranquilo: boolean;
  proxima: { aulas: number; eventos: UserEvento[]; feriados: Array<{ data: string; nome: string }>; acabou: boolean };
}

/** Resumo da semana de `hoje`. Sai só dos registros: nada é guardado à parte. */
export function resumoDaSemana(p: {
  hoje: string;
  semestre: SemestreConfig;
  materias: UserMateria[];
  faltas: UserFalta[];
  eventos: UserEvento[];
  stats: MateriaStats[];
}): ResumoSemana {
  const segunda = segundaDe(p.hoje);
  const temSabado = p.materias.some((m) => m.horarios.some((h) => h.diaSemana === 6));
  const uteis = temSabado ? 6 : 5;
  const naSemana = p.faltas.filter((f) => gastaSaldo(f) && f.data >= segunda && f.data <= addDaysIso(segunda, 6));
  // Dois turnos da mesma matéria no mesmo dia são uma falta só.
  const unicas = (lista: UserFalta[]) => new Set(lista.map((f) => `${f.materiaId} ${f.data}`)).size;
  const dias = faixaDeDias(segunda, uteis).map((data) => ({
    data,
    faltas: unicas(naSemana.filter((f) => f.data === data)),
    marca: marcaDoDia(p.faltas, aulasDoDia(p.materias, p.semestre, data).length, data),
  }));
  const seguinte = addDaysIso(segunda, 7);
  const fim = addDaysIso(seguinte, 6);
  const apertadas = porUrgencia(p.stats).slice(0, 3);
  return {
    dias,
    faltas: unicas(naSemana),
    horas: naSemana.reduce((soma, f) => soma + getEffectiveFaltaHoras(f), 0),
    apertadas,
    tudoTranquilo: apertadas.every(semRisco),
    proxima: {
      aulas: faixaDeDias(seguinte, 6).reduce((n, d) => n + aulasDoDia(p.materias, p.semestre, d).length, 0),
      eventos: p.eventos
        .filter((e) => e.data >= seguinte && e.data <= fim && e.tipo !== 'sem_aula')
        .sort((a, b) => a.data.localeCompare(b.data)),
      feriados: p.semestre.feriados.filter((f) => f.data >= seguinte && f.data <= fim),
      acabou: seguinte > p.semestre.dataFim,
    },
  };
}

export const TIPOS_EVENTO: Record<UserEventoTipo, string> = {
  prova: 'Prova',
  teste: 'Teste',
  trabalho: 'Trabalho',
  trabalho_grupo: 'Trabalho em grupo',
  seminario: 'Seminário',
  apresentacao: 'Apresentação',
  sem_aula: 'Sem aula',
};
export const tituloDoEvento = (e: UserEvento) => `${TIPOS_EVENTO[e.tipo]} de ${e.disciplinaNome}`;
export const detalheDoEvento = (e: UserEvento) =>
  [e.titulo === TIPOS_EVENTO[e.tipo] ? '' : e.titulo, e.horario && hora(e.horario), e.grupo, e.detalhes].filter(Boolean).join(' · ');
