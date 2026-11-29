import {
  AvisoColetivo,
  DiaSemana,
  RiskLevel,
  SemestreConfig,
  UserEvento,
  UserFalta,
  UserMateria,
} from '../types/domain';
import {
  addDaysIso,
  calculateMateriaStats,
  formatNumberClean,
  getDiaSemanaFromIso,
  getMateriaBlocos,
  isFeriado,
  parseIsoUtc,
  round2,
  simulateAbsenceRange,
} from './attendance';
import { resolveDisciplinaKey } from './disciplinaKey';

export type EvaluativeEventType =
  | 'prova'
  | 'teste'
  | 'seminario'
  | 'apresentacao'
  | 'trabalho'
  | 'trabalho_grupo';

export type AgendaFilterGroup =
  | 'todos'
  | 'provas_testes'
  | 'seminarios_apresentacoes'
  | 'trabalhos';

export const EVALUATIVE_EVENT_TYPES: EvaluativeEventType[] = [
  'prova',
  'teste',
  'seminario',
  'apresentacao',
  'trabalho',
  'trabalho_grupo',
];

const EVALUATIVE_SET = new Set<string>(EVALUATIVE_EVENT_TYPES);

const SHORT_MONTHS_UPPER = [
  'JAN',
  'FEV',
  'MAR',
  'ABR',
  'MAI',
  'JUN',
  'JUL',
  'AGO',
  'SET',
  'OUT',
  'NOV',
  'DEZ',
];

const FULL_WEEKDAYS_PT = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

export function isEvaluativeEventType(tipo: string): tipo is EvaluativeEventType {
  return EVALUATIVE_SET.has(tipo);
}

export function matchesAgendaFilter(
  tipo: EvaluativeEventType,
  filter: AgendaFilterGroup
): boolean {
  if (filter === 'todos') return true;
  if (filter === 'provas_testes') return tipo === 'prova' || tipo === 'teste';
  if (filter === 'seminarios_apresentacoes') {
    return tipo === 'seminario' || tipo === 'apresentacao';
  }
  if (filter === 'trabalhos') {
    return tipo === 'trabalho' || tipo === 'trabalho_grupo';
  }
  return true;
}

export function diffDaysIso(fromIso: string, toIso: string): number {
  const fromMs = parseIsoUtc(fromIso).getTime();
  const toMs = parseIsoUtc(toIso).getTime();
  return Math.round((toMs - fromMs) / (1000 * 60 * 60 * 24));
}

export function formatAgendaDateHeader(isoDate: string): string {
  const [, mRaw, dRaw] = isoDate.split('-');
  const monthIdx = Math.max(0, Math.min(11, (Number(mRaw) || 1) - 1));
  const dow = getDiaSemanaFromIso(isoDate);
  const weekday = FULL_WEEKDAYS_PT[dow] || 'Dia';
  return `${dRaw} ${SHORT_MONTHS_UPPER[monthIdx]} • ${weekday}`;
}

export function buildCountdownBadge(
  isoDate: string,
  todayStr: string
): { label: string; urgency: 'today' | 'soon' | 'normal' | 'past' } {
  const diff = diffDaysIso(todayStr, isoDate);
  if (diff === 0) return { label: 'HOJE', urgency: 'today' };
  if (diff === 1) return { label: 'AMANHÃ', urgency: 'soon' };
  if (diff > 1) return { label: `Em ${diff} dias`, urgency: 'normal' };
  const abs = Math.abs(diff);
  return {
    label: abs === 1 ? 'Ontem' : `Há ${abs} dias`,
    urgency: 'past',
  };
}

export function countRealClassesUntilEvent(params: {
  materia?: UserMateria;
  todayStr: string;
  eventDate: string;
  semestreConfig: SemestreConfig;
  faltas: UserFalta[];
}): number | null {
  const { materia, todayStr, eventDate, semestreConfig, faltas } = params;
  if (!materia) return null;
  if (eventDate <= todayStr) return 0;

  const holidaySet = new Set(semestreConfig.feriados.map((f) => f.data));
  const semAulaDates = new Set(
    faltas
      .filter((f) => f.materiaId === materia.id && f.tipo === 'sem_aula')
      .map((f) => f.data)
  );
  const classDays = new Set(materia.horarios.map((h) => h.diaSemana));
  if (classDays.size === 0) return 0;

  let cursor = addDaysIso(todayStr, 1);
  let count = 0;
  let guard = 0;
  while (cursor <= eventDate && guard < 400) {
    const dow = getDiaSemanaFromIso(cursor);
    if (
      dow >= 1 &&
      dow <= 6 &&
      classDays.has(dow as DiaSemana) &&
      !holidaySet.has(cursor) &&
      !semAulaDates.has(cursor)
    ) {
      count += 1;
    }
    cursor = addDaysIso(cursor, 1);
    guard += 1;
  }
  return count;
}

export interface EveAbsenceVerdict {
  eveDate: string;
  hasClassOnEve: boolean;
  hoursOnEve: number;
  canSkipEve: boolean;
  statusAfter?: RiskLevel;
  reason: string;
}

export function evaluateEveAbsence(params: {
  materia?: UserMateria;
  eventDate: string;
  faltas: UserFalta[];
  semestreConfig: SemestreConfig;
  todayStr: string;
}): EveAbsenceVerdict {
  const { materia, eventDate, faltas, semestreConfig, todayStr } = params;
  const eveDate = addDaysIso(eventDate, -1);

  if (eveDate < todayStr) {
    return {
      eveDate,
      hasClassOnEve: false,
      hoursOnEve: 0,
      canSkipEve: false,
      reason: 'A véspera desta entrega já passou.',
    };
  }

  if (!materia) {
    return {
      eveDate,
      hasClassOnEve: false,
      hoursOnEve: 0,
      canSkipEve: true,
      reason:
        'Disciplina não vinculada à sua grade fixa — confira sua agenda da véspera para decidir.',
    };
  }

  const holiday = isFeriado(eveDate, semestreConfig.feriados);
  if (holiday) {
    return {
      eveDate,
      hasClassOnEve: false,
      hoursOnEve: 0,
      canSkipEve: true,
      reason: `Véspera já é feriado (${holiday.nome}) — dia livre para revisar!`,
    };
  }

  const semAulaOnEve = faltas.some(
    (f) => f.materiaId === materia.id && f.data === eveDate && f.tipo === 'sem_aula'
  );
  if (semAulaOnEve) {
    return {
      eveDate,
      hasClassOnEve: false,
      hoursOnEve: 0,
      canSkipEve: true,
      reason: `Você já marcou "Sem Aula" na véspera em ${materia.nome} — zero impacto na cota.`,
    };
  }

  const sim = simulateAbsenceRange(
    [materia],
    faltas,
    semestreConfig,
    eveDate,
    eveDate,
    todayStr
  );

  if (sim.itens.length === 0) {
    return {
      eveDate,
      hasClassOnEve: false,
      hoursOnEve: 0,
      canSkipEve: true,
      reason: `Sem aula de ${materia.nome} na véspera — folga garantida para focar na entrega.`,
    };
  }

  const item = sim.itens[0];
  const hours = item.horasSimuladas;
  const depois = item.depois;
  const remainingText =
    depois.unidade === 'h'
      ? `${formatNumberClean(depois.restanteLivre)}h livres`
      : `${formatNumberClean(depois.restanteLivre)} encontro(s) livre(s)`;

  if (depois.status === 'ESTOURADO') {
    const excUnit = depois.unidade === 'h' ? 'h' : ' encontro(s)';
    return {
      eveDate,
      hasClassOnEve: true,
      hoursOnEve: hours,
      canSkipEve: false,
      statusAfter: depois.status,
      reason: `Melhor não! Faltar na véspera (−${formatNumberClean(hours)}h) estoura a cota em ${formatNumberClean(depois.excedidoPor)}${excUnit}.`,
    };
  }

  if (depois.status === 'CRÍTICO' || depois.zonaAmarela) {
    return {
      eveDate,
      hasClassOnEve: true,
      hoursOnEve: hours,
      canSkipEve: true,
      statusAfter: depois.status,
      reason: `Dá, mas no limite! Faltar na véspera (−${formatNumberClean(hours)}h) coloca ${materia.nome} em ${depois.status} (${remainingText}).`,
    };
  }

  // Also check if another class happens on the eve so student gets full context
  const currentStats = calculateMateriaStats(materia, faltas, semestreConfig, todayStr);
  const pctAfter = round2(depois.percentualConsumido);
  const pctBefore = round2(currentStats.percentualConsumido);

  return {
    eveDate,
    hasClassOnEve: true,
    hoursOnEve: hours,
    canSkipEve: true,
    statusAfter: depois.status,
    reason: `Sim! Faltar na véspera (−${formatNumberClean(hours)}h) sobe a cota de ${pctBefore}% para ${pctAfter}% (restarão ${remainingText}).`,
  };
}

export interface CondensedAgendaItem {
  id: string;
  source: 'personal' | 'collective';
  data: string;
  tipo: EvaluativeEventType;
  disciplinaNome: string;
  titulo: string;
  horario?: string;
  detalhes?: string;
  grupo?: string;
  autorNome?: string;
  confirmacoes?: number;
  materia?: UserMateria;
  aulasReaisRestantes: number | null;
  eveVerdict: EveAbsenceVerdict;
  rawEvento?: UserEvento;
  rawAviso?: AvisoColetivo;
}

export interface CondensedAgendaGroup {
  data: string;
  dateHeader: string;
  countdownLabel: string;
  countdownUrgency: 'today' | 'soon' | 'normal' | 'past';
  freeDaysGapFromPrev: number;
  items: CondensedAgendaItem[];
}

export function buildCondensedAgendaGroups(params: {
  todayStr: string;
  semestreConfig: SemestreConfig;
  materias: UserMateria[];
  faltas: UserFalta[];
  eventos: UserEvento[];
  avisosColetivos: AvisoColetivo[];
  filter?: AgendaFilterGroup;
  showPast?: boolean;
}): CondensedAgendaGroup[] {
  const {
    todayStr,
    semestreConfig,
    materias,
    faltas,
    eventos,
    avisosColetivos,
    filter = 'todos',
    showPast = false,
  } = params;

  const materiaById = new Map(materias.map((m) => [m.id, m]));
  const materiaByKey = new Map(materias.map((m) => [resolveDisciplinaKey(m), m]));

  const unified: CondensedAgendaItem[] = [];

  for (const ev of eventos) {
    if (!isEvaluativeEventType(ev.tipo)) continue;
    if (!showPast && ev.data < todayStr) continue;
    if (!matchesAgendaFilter(ev.tipo, filter)) continue;

    const matchedMat =
      (ev.materiaId ? materiaById.get(ev.materiaId) : undefined) ||
      (ev.disciplinaKey ? materiaByKey.get(ev.disciplinaKey) : undefined);

    unified.push({
      id: `ev_${ev.id}`,
      source: 'personal',
      data: ev.data,
      tipo: ev.tipo,
      disciplinaNome: ev.disciplinaNome,
      titulo: ev.titulo,
      horario: ev.horario,
      detalhes: ev.detalhes,
      grupo: ev.grupo,
      materia: matchedMat,
      aulasReaisRestantes: countRealClassesUntilEvent({
        materia: matchedMat,
        todayStr,
        eventDate: ev.data,
        semestreConfig,
        faltas,
      }),
      eveVerdict: evaluateEveAbsence({
        materia: matchedMat,
        eventDate: ev.data,
        faltas,
        semestreConfig,
        todayStr,
      }),
      rawEvento: ev,
    });
  }

  for (const av of avisosColetivos) {
    if (!isEvaluativeEventType(av.tipo)) continue;
    if (!showPast && av.data < todayStr) continue;
    if (!matchesAgendaFilter(av.tipo, filter)) continue;

    const matchedMat = materiaByKey.get(av.disciplinaKey);
    unified.push({
      id: `av_${av.id}`,
      source: 'collective',
      data: av.data,
      tipo: av.tipo,
      disciplinaNome: av.disciplinaNome,
      titulo: av.mensagem,
      autorNome: av.autorNome,
      confirmacoes: av.confirmacoes,
      materia: matchedMat,
      aulasReaisRestantes: countRealClassesUntilEvent({
        materia: matchedMat,
        todayStr,
        eventDate: av.data,
        semestreConfig,
        faltas,
      }),
      eveVerdict: evaluateEveAbsence({
        materia: matchedMat,
        eventDate: av.data,
        faltas,
        semestreConfig,
        todayStr,
      }),
      rawAviso: av,
    });
  }

  // Group chronologically by YYYY-MM-DD (skipping empty days completely)
  const groupedMap = new Map<string, CondensedAgendaItem[]>();
  for (const item of unified) {
    const arr = groupedMap.get(item.data) || [];
    arr.push(item);
    groupedMap.set(item.data, arr);
  }

  const sortedDates = Array.from(groupedMap.keys()).sort((a, b) =>
    a.localeCompare(b)
  );

  return sortedDates.map((data, idx) => {
    const items = (groupedMap.get(data) || []).sort((a, b) =>
      (a.horario || '99:99').localeCompare(b.horario || '99:99')
    );
    const countdown = buildCountdownBadge(data, todayStr);
    const freeDaysGapFromPrev =
      idx === 0 ? 0 : Math.max(0, diffDaysIso(sortedDates[idx - 1], data) - 1);

    return {
      data,
      dateHeader: formatAgendaDateHeader(data),
      countdownLabel: countdown.label,
      countdownUrgency: countdown.urgency,
      freeDaysGapFromPrev,
      items,
    };
  });
}

export function getSuggestedEventHorario(
  materia: UserMateria | undefined,
  isoDate: string
): string | undefined {
  if (!materia || !isoDate) return undefined;
  const dow = getDiaSemanaFromIso(isoDate);
  const match = getMateriaBlocos(materia).find((b) => b.diaSemana === dow);
  return match?.horarioInicio || materia.horarios[0]?.horarioInicio;
}
