import {
  AvisoColetivo,
  BlocoAula,
  DiaSemana,
  HorarioAula,
  PeriodoId,
  SemAulaConsenso,
  SemestreConfig,
  UserEvento,
  UserFalta,
  UserMateria,
} from '../types/domain';
import { addDaysIso, formatIsoUtc, getDiaSemanaFromIso, getEffectiveFaltaHoras, getMateriaBlocos } from './attendance';
import { getClassSemAulaConsensus, resolveDisciplinaKey } from './disciplinaKey';

export type CalendarFilterMode = 'all' | 'avaliacoes' | 'sem_aula' | 'aulas' | 'faltas';

export type CalendarBadgeType =
  | 'prova'
  | 'teste'
  | 'trabalho'
  | 'trabalho_grupo'
  | 'seminario'
  | 'apresentacao'
  | 'sem_aula'
  | 'mudanca_sala'
  | 'aviso'
  | 'falta'
  | 'programada'
  | 'feriado'
  | 'aula';

export interface CalendarBadgeMeta {
  type: CalendarBadgeType;
  label: string;
  shortLabel: string;
  bgColor: string;
  textColor: string;
  borderColor: string;
  dotColor: string;
  badgeClass: string;
  dotClass: string;
}

export interface CalendarDayItem {
  id: string;
  kind: 'holiday' | 'class' | 'evento' | 'aviso';
  badgeType: CalendarBadgeType;
  title: string;
  subtitle?: string;
  disciplinaNome?: string;
  periodo?: PeriodoId;
  materia?: UserMateria;
  horario?: HorarioAula;
  bloco?: BlocoAula;
  falta?: UserFalta;
  evento?: UserEvento;
  aviso?: AvisoColetivo;
  grupo?: string;
  horarioTexto?: string;
  isCollective?: boolean;
  semAulaConsensusCount?: number;
  semAulaAutorHint?: string;
}

export interface CalendarDayCell {
  isoDate: string;
  dayNumber: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isHoliday: boolean;
  holidayName?: string;
  items: CalendarDayItem[];
  iconSummary: CalendarBadgeType[];
  classesCount: number;
  highlightCount: number;
}

export interface CalendarMonthSummary {
  provas: number;
  trabalhos: number;
  seminarios: number;
  semAula: number;
  aulas: number;
}

const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const BADGE_PRIORITY: CalendarBadgeType[] = [
  'prova',
  'teste',
  'trabalho_grupo',
  'trabalho',
  'seminario',
  'apresentacao',
  'sem_aula',
  'mudanca_sala',
  'falta',
  'programada',
  'aviso',
  'feriado',
  'aula',
];

export function getCalendarBadgeMeta(type: CalendarBadgeType): CalendarBadgeMeta {
  switch (type) {
    case 'prova':
      return {
        type,
        label: 'Prova',
        shortLabel: 'Prova',
        bgColor: '#FCE7F3',
        textColor: '#BE185D',
        borderColor: '#F9A8D4',
        dotColor: '#EC1580',
        badgeClass:
          'bg-[#FCE7F3] text-[#BE185D] border-[#F9A8D4] dark:bg-[#EC1580]/20 dark:text-[#FF70B8] dark:border-[#EC1580]/50',
        dotClass: 'bg-[#EC1580] dark:bg-[#FF2E93]',
      };
    case 'teste':
      return {
        type,
        label: 'Teste',
        shortLabel: 'Teste',
        bgColor: '#FFE4E6',
        textColor: '#BE123C',
        borderColor: '#FDA4AF',
        dotColor: '#E11D48',
        badgeClass:
          'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-500/20 dark:text-rose-200 dark:border-rose-400/50',
        dotClass: 'bg-rose-600 dark:bg-rose-400',
      };
    case 'trabalho':
      return {
        type,
        label: 'Trabalho',
        shortLabel: 'Trab.',
        bgColor: '#FEF3C7',
        textColor: '#B45309',
        borderColor: '#FCD34D',
        dotColor: '#D97706',
        badgeClass:
          'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D] dark:bg-amber-500/20 dark:text-amber-200 dark:border-amber-400/50',
        dotClass: 'bg-[#D97706] dark:bg-amber-400',
      };
    case 'trabalho_grupo':
      return {
        type,
        label: 'Trabalho em grupo',
        shortLabel: 'Grupo',
        bgColor: '#EDE9FE',
        textColor: '#6D28D9',
        borderColor: '#C4B5FD',
        dotColor: '#7C3AED',
        badgeClass:
          'bg-[#EDE9FE] text-[#6D28D9] border-[#C4B5FD] dark:bg-violet-500/20 dark:text-violet-200 dark:border-violet-400/50',
        dotClass: 'bg-[#7C3AED] dark:bg-violet-400',
      };
    case 'seminario':
      return {
        type,
        label: 'Seminário',
        shortLabel: 'Semin',
        bgColor: '#E0F2FE',
        textColor: '#0369A1',
        borderColor: '#7DD3FC',
        dotColor: '#0284C7',
        badgeClass:
          'bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC] dark:bg-sky-500/20 dark:text-sky-200 dark:border-sky-400/50',
        dotClass: 'bg-[#0284C7] dark:bg-sky-400',
      };
    case 'apresentacao':
      return {
        type,
        label: 'Apresentação',
        shortLabel: 'Apres.',
        bgColor: '#CFFAFE',
        textColor: '#0E7490',
        borderColor: '#67E8F9',
        dotColor: '#0891B2',
        badgeClass:
          'bg-cyan-100 text-cyan-800 border-cyan-300 dark:bg-cyan-500/20 dark:text-cyan-200 dark:border-cyan-400/50',
        dotClass: 'bg-cyan-600 dark:bg-cyan-400',
      };
    case 'sem_aula':
      return {
        type,
        label: 'Não tem aula',
        shortLabel: 'S/aula',
        bgColor: '#DCFCE7',
        textColor: '#15803D',
        borderColor: '#86EFAC',
        dotColor: '#16A34A',
        badgeClass:
          'bg-[#DCFCE7] text-[#15803D] border-[#86EFAC] dark:bg-emerald-500/20 dark:text-emerald-200 dark:border-emerald-400/50',
        dotClass: 'bg-[#16A34A] dark:bg-emerald-400',
      };
    case 'mudanca_sala':
      return {
        type,
        label: 'Mudança de sala',
        shortLabel: 'Sala',
        bgColor: '#FFEDD5',
        textColor: '#C2410C',
        borderColor: '#FDBA74',
        dotColor: '#EA580C',
        badgeClass:
          'bg-[#FFEDD5] text-[#C2410C] border-[#FDBA74] dark:bg-orange-500/20 dark:text-orange-200 dark:border-orange-400/50',
        dotClass: 'bg-[#EA580C] dark:bg-orange-400',
      };
    case 'aviso':
      return {
        type,
        label: 'Aviso da turma',
        shortLabel: 'Aviso',
        bgColor: '#DBEAFE',
        textColor: '#1E3A8A',
        borderColor: '#93C5FD',
        dotColor: '#1E3A8A',
        badgeClass:
          'bg-[#DBEAFE] text-[#1E3A8A] border-[#93C5FD] dark:bg-blue-500/20 dark:text-blue-200 dark:border-blue-400/50',
        dotClass: 'bg-[#1E3A8A] dark:bg-[#60A5FA]',
      };
    case 'falta':
      return {
        type,
        label: 'Falta registrada',
        shortLabel: 'Faltei',
        bgColor: '#E0E7FF',
        textColor: '#0E1A59',
        borderColor: '#A5B4FC',
        dotColor: '#0E1A59',
        badgeClass:
          'bg-[#E0E7FF] text-[#0E1A59] border-[#A5B4FC] dark:bg-indigo-500/25 dark:text-indigo-200 dark:border-indigo-400/50',
        dotClass: 'bg-[#0E1A59] dark:bg-[#818CF8]',
      };
    case 'programada':
      return {
        type,
        label: 'Falta programada',
        shortLabel: 'Prog.',
        bgColor: '#FCE7F3',
        textColor: '#9D174D',
        borderColor: '#F9A8D4',
        dotColor: '#EC1580',
        badgeClass:
          'bg-[#FCE7F3] text-[#9D174D] border-[#F9A8D4] dark:bg-[#EC1580]/20 dark:text-[#FF70B8] dark:border-[#EC1580]/50',
        dotClass: 'bg-[#EC1580] dark:bg-[#FF2E93]',
      };
    case 'feriado':
      return {
        type,
        label: 'Feriado / Recesso',
        shortLabel: 'Fer.',
        bgColor: '#CCFBF1',
        textColor: '#0F766E',
        borderColor: '#5EEAD4',
        dotColor: '#0F766E',
        badgeClass:
          'bg-[#CCFBF1] text-[#0F766E] border-[#5EEAD4] dark:bg-teal-500/20 dark:text-teal-200 dark:border-teal-400/50',
        dotClass: 'bg-[#0F766E] dark:bg-teal-400',
      };
    case 'aula':
    default:
      return {
        type: 'aula',
        label: 'Aula prevista',
        shortLabel: 'Aula',
        bgColor: '#F1F5F9',
        textColor: '#334155',
        borderColor: '#CBD5E1',
        dotColor: '#475569',
        badgeClass:
          'bg-slate-100 text-slate-700 border-slate-300 dark:bg-[#142263] dark:text-[#A5B4FC] dark:border-[#24368A]',
        dotClass: 'bg-slate-600 dark:bg-[#60A5FA]',
      };
  }
}

export function getMonthLabelPtBr(year: number, monthIndex0: number): string {
  const safeMonth = ((monthIndex0 % 12) + 12) % 12;
  return `${MONTH_NAMES_PT[safeMonth]} ${year}`;
}

export function shiftYearMonth(
  year: number,
  monthIndex0: number,
  deltaMonths: number
): { year: number; monthIndex0: number } {
  const d = new Date(Date.UTC(year, monthIndex0 + deltaMonths, 1));
  return { year: d.getUTCFullYear(), monthIndex0: d.getUTCMonth() };
}

export function parseYearMonthFromIso(isoDate: string): { year: number; monthIndex0: number } {
  const [y, m] = isoDate.split('-').map(Number);
  return {
    year: Number.isFinite(y) && y > 1900 ? y : 2026,
    monthIndex0: Number.isFinite(m) && m >= 1 && m <= 12 ? m - 1 : 0,
  };
}

function matchesFilter(badge: CalendarBadgeType, filter: CalendarFilterMode): boolean {
  if (filter === 'all') return true;
  if (filter === 'avaliacoes') {
    return (
      badge === 'prova' ||
      badge === 'teste' ||
      badge === 'trabalho' ||
      badge === 'trabalho_grupo' ||
      badge === 'seminario' ||
      badge === 'apresentacao'
    );
  }
  if (filter === 'sem_aula') {
    return badge === 'sem_aula' || badge === 'feriado';
  }
  if (filter === 'aulas') {
    return badge === 'aula' || badge === 'mudanca_sala';
  }
  if (filter === 'faltas') {
    return badge === 'falta' || badge === 'programada';
  }
  return true;
}

export function buildCalendarMonthCells(params: {
  year: number;
  monthIndex0: number;
  todayStr: string;
  semestreConfig: SemestreConfig;
  materias: UserMateria[];
  faltas: UserFalta[];
  eventos: UserEvento[];
  avisosColetivos: AvisoColetivo[];
  semAulaConsensoMap?: Record<string, SemAulaConsenso>;
  activeFilter?: CalendarFilterMode;
}): CalendarDayCell[] {
  const {
    year,
    monthIndex0,
    todayStr,
    semestreConfig,
    materias,
    faltas,
    eventos,
    avisosColetivos,
    semAulaConsensoMap = {},
    activeFilter = 'all',
  } = params;

  const firstOfMonth = new Date(Date.UTC(year, monthIndex0, 1));
  const startDow = firstOfMonth.getUTCDay(); // 0=Dom..6=Sáb
  const lastOfMonth = new Date(Date.UTC(year, monthIndex0 + 1, 0));
  const daysInMonth = lastOfMonth.getUTCDate();
  const totalCells = startDow + daysInMonth > 35 ? 42 : 35;

  const gridStartIso = addDaysIso(formatIsoUtc(firstOfMonth), -startDow);

  const holidayMap = new Map(semestreConfig.feriados.map((f) => [f.data, f]));
  const materiaKeyToName = new Map(materias.map((m) => [resolveDisciplinaKey(m), m]));

  const faltasByDate = new Map<string, UserFalta[]>();
  for (const f of faltas) {
    const arr = faltasByDate.get(f.data) || [];
    arr.push(f);
    faltasByDate.set(f.data, arr);
  }

  const eventosByDate = new Map<string, UserEvento[]>();
  for (const ev of eventos) {
    const arr = eventosByDate.get(ev.data) || [];
    arr.push(ev);
    eventosByDate.set(ev.data, arr);
  }

  const avisosByDate = new Map<string, AvisoColetivo[]>();
  for (const av of avisosColetivos) {
    const arr = avisosByDate.get(av.data) || [];
    arr.push(av);
    avisosByDate.set(av.data, arr);
  }

  const cells: CalendarDayCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    const isoDate = addDaysIso(gridStartIso, i);
    const [cellY, cellM, cellD] = isoDate.split('-').map(Number);
    const inCurrentMonth = cellY === year && cellM - 1 === monthIndex0;
    const dow = getDiaSemanaFromIso(isoDate);
    const feriado = holidayMap.get(isoDate);
    const dayFaltas = faltasByDate.get(isoDate) || [];
    const dayEventos = eventosByDate.get(isoDate) || [];
    const dayAvisos = avisosByDate.get(isoDate) || [];

    const rawItems: CalendarDayItem[] = [];

    if (feriado) {
      rawItems.push({
        id: `hol_${isoDate}`,
        kind: 'holiday',
        badgeType: 'feriado',
        title: `Não tem aula · ${feriado.nome}`,
        subtitle: 'Feriado ou recesso acadêmico oficial',
      });
    }

    // Personal events (Prova, Trabalho, Trabalho em grupo, Seminário, Sem aula)
    for (const ev of dayEventos) {
      const matchedMat = ev.materiaId
        ? materias.find((m) => m.id === ev.materiaId)
        : ev.disciplinaKey
        ? materiaKeyToName.get(ev.disciplinaKey)
        : undefined;
      const meta = getCalendarBadgeMeta(ev.tipo);
      const prefix =
        ev.tipo === 'sem_aula' ? 'Não tem aula' : meta.label;
      rawItems.push({
        id: `ev_${ev.id}`,
        kind: 'evento',
        badgeType: ev.tipo,
        title: `${prefix} de ${ev.disciplinaNome}`,
        subtitle: [ev.titulo, ev.grupo, ev.horario, ev.detalhes].filter(Boolean).join(' · '),
        disciplinaNome: ev.disciplinaNome,
        periodo: matchedMat?.periodo,
        materia: matchedMat,
        evento: ev,
        grupo: ev.grupo,
        horarioTexto: ev.horario,
        isCollective: false,
      });
    }

    // Collective notices / shared class events
    for (const av of dayAvisos) {
      const matchedMat = materiaKeyToName.get(av.disciplinaKey);
      const meta = getCalendarBadgeMeta(av.tipo);
      const prefix =
        av.tipo === 'sem_aula'
          ? 'Não tem aula'
          : av.tipo === 'mudanca_sala'
          ? 'Mudança de sala'
          : meta.label;
      rawItems.push({
        id: `av_${av.id}`,
        kind: 'aviso',
        badgeType: av.tipo,
        title: `${prefix} de ${av.disciplinaNome}`,
        subtitle: av.mensagem,
        disciplinaNome: av.disciplinaNome,
        periodo: matchedMat?.periodo,
        materia: matchedMat,
        aviso: av,
        isCollective: true,
      });
    }

    // Regular scheduled classes within semester bounds on non-holiday weekdays
    const inSemester =
      isoDate >= semestreConfig.dataInicio && isoDate <= semestreConfig.dataFim;
    if (inSemester && !feriado && dow >= 1 && dow <= 6) {
      const typedDow = dow as DiaSemana;
      const matchingClasses: Array<{ materia: UserMateria; horario: HorarioAula; bloco: BlocoAula }> = [];
      for (const m of materias) {
        for (const b of getMateriaBlocos(m)) {
          if (b.diaSemana === typedDow) {
            matchingClasses.push({
              materia: m,
              bloco: b,
              horario: {
                diaSemana: b.diaSemana,
                horarioInicio: b.horarioInicio,
                horarioFim: b.horarioFim,
                horas: b.horas,
                local: b.local,
                modalidadeTag: b.modalidadeTag,
              },
            });
          }
        }
      }
      matchingClasses.sort((a, b) => a.horario.horarioInicio.localeCompare(b.horario.horarioInicio));

      for (const { materia, horario, bloco } of matchingClasses) {
        const faltaRecord =
          dayFaltas.find((f) => f.materiaId === materia.id && f.blocoId === bloco.id) ||
          dayFaltas.find((f) => f.materiaId === materia.id && !f.blocoId);
        const discKey = resolveDisciplinaKey(materia);
        const consensus = getClassSemAulaConsensus({
          semestreId: semestreConfig.id,
          disciplinaKey: discKey,
          data: isoDate,
          consensoMap: semAulaConsensoMap,
          avisosColetivos,
        });
        const badgeType: CalendarBadgeType = faltaRecord
          ? faltaRecord.tipo === 'sem_aula'
            ? 'sem_aula'
            : faltaRecord.tipo === 'programada'
            ? 'programada'
            : 'falta'
          : 'aula';

        const titlePrefix =
          badgeType === 'sem_aula'
            ? `Não tem aula de ${materia.nome}`
            : badgeType === 'falta'
            ? `Faltei em ${materia.nome} (−${getEffectiveFaltaHoras(faltaRecord!)}h)`
            : badgeType === 'programada'
            ? `Falta programada · ${materia.nome} (−${getEffectiveFaltaHoras(faltaRecord!)}h)`
            : materia.nome;

        rawItems.push({
          id: `cls_${materia.id}_${bloco.id}`,
          kind: 'class',
          badgeType,
          title: titlePrefix,
          subtitle: `${horario.horarioInicio}–${horario.horarioFim} (${horario.horas}h)`,
          disciplinaNome: materia.nome,
          periodo: materia.periodo,
          materia,
          horario,
          bloco,
          falta: faltaRecord,
          horarioTexto: `${horario.horarioInicio}–${horario.horarioFim}`,
          semAulaConsensusCount: consensus.count,
          semAulaAutorHint: consensus.autorHint,
        });
      }
    }

    const filteredItems = rawItems.filter((item) => matchesFilter(item.badgeType, activeFilter));

    const uniqueBadges = new Set(filteredItems.map((it) => it.badgeType));
    if (
      activeFilter === 'all' &&
      filteredItems.some((it) => it.kind === 'class' && (it.semAulaConsensusCount || 0) > 0)
    ) {
      uniqueBadges.add('sem_aula');
    }
    const iconSummary = BADGE_PRIORITY.filter((b) => uniqueBadges.has(b));

    const classesCount = filteredItems.filter((it) => it.kind === 'class').length;
    const highlightCount = filteredItems.filter((it) => it.badgeType !== 'aula').length;

    cells.push({
      isoDate,
      dayNumber: cellD,
      inCurrentMonth,
      isToday: isoDate === todayStr,
      isHoliday: Boolean(feriado),
      holidayName: feriado?.nome,
      items: filteredItems,
      iconSummary,
      classesCount,
      highlightCount,
    });
  }

  return cells;
}

export function countMonthSummary(cells: CalendarDayCell[]): CalendarMonthSummary {
  const summary: CalendarMonthSummary = {
    provas: 0,
    trabalhos: 0,
    seminarios: 0,
    semAula: 0,
    aulas: 0,
  };

  for (const cell of cells) {
    if (!cell.inCurrentMonth) continue;
    for (const item of cell.items) {
      if (item.badgeType === 'prova' || item.badgeType === 'teste') summary.provas += 1;
      else if (item.badgeType === 'trabalho' || item.badgeType === 'trabalho_grupo') summary.trabalhos += 1;
      else if (item.badgeType === 'seminario' || item.badgeType === 'apresentacao') summary.seminarios += 1;
      else if (item.badgeType === 'sem_aula' || item.badgeType === 'feriado') summary.semAula += 1;
      else if (item.badgeType === 'aula') summary.aulas += 1;
    }
  }

  return summary;
}
