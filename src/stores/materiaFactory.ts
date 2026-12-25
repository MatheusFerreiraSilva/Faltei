import {
  BlocoAula,
  CatalogoDisciplina,
  DiaSemana,
  HorarioAula,
  SemestreConfig,
  UserMateria,
} from '../types/domain';
import { countScheduledMeetings, normalizeBlocosFromHorarios } from '../utils/attendance';

export function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9._-]/g, '_');
}

const VALID_TIME_24H_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function normalizeTime24h(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  const singleDigit = /^(\d):([0-5]\d)$/.exec(trimmed);
  const candidate = singleDigit ? `0${singleDigit[1]}:${singleDigit[2]}` : trimmed;
  return VALID_TIME_24H_RE.test(candidate) ? candidate : fallback;
}

export function sanitizeHorariosList(rawHorarios: HorarioAula[]): HorarioAula[] {
  const safe = rawHorarios.slice(0, 7).map((h) => {
    const dow = Math.min(6, Math.max(1, Math.round(Number(h.diaSemana) || 1))) as DiaSemana;
    const horas = Math.max(0.5, Math.min(24, Number(h.horas) || 2));
    return {
      diaSemana: dow,
      horarioInicio: normalizeTime24h(h.horarioInicio, '08:00'),
      horarioFim: normalizeTime24h(h.horarioFim, '10:00'),
      horas,
      ...(typeof h.local === 'string' && h.local.trim()
        ? { local: h.local.trim().slice(0, 160) }
        : {}),
      ...(typeof h.modalidadeTag === 'string' && h.modalidadeTag.trim()
        ? { modalidadeTag: h.modalidadeTag.trim().slice(0, 60) }
        : {}),
    };
  });
  return safe.length > 0
    ? safe
    : [{ diaSemana: 1, horarioInicio: '08:00', horarioFim: '10:00', horas: 2 }];
}

export function buildMateriaFromCatalogo(
  cat: CatalogoDisciplina,
  userId: string,
  semestre: SemestreConfig,
  defaultPercentual = 25
): Omit<UserMateria, 'createdAt' | 'updatedAt'> {
  const encontrosTotais = Math.max(
    1,
    countScheduledMeetings(cat.horarios, semestre.dataInicio, semestre.dataFim, semestre.feriados)
  );
  const pct = Math.max(1, Math.min(99, Math.round(defaultPercentual || 25)));
  const blocosAula: BlocoAula[] =
    cat.blocosAula && cat.blocosAula.length > 0
      ? cat.blocosAula.slice(0, 14)
      : normalizeBlocosFromHorarios(cat.horarios, cat.local || '', cat.id);
  return {
    id: generateDocId('mat'),
    userId,
    catalogoId: cat.id,
    disciplinaKey: cat.id,
    semestreId: semestre.id,
    nome: cat.nome.slice(0, 160),
    local: (cat.local || '').slice(0, 160),
    periodo: cat.periodo,
    horarios: cat.horarios.slice(0, 7),
    blocosAula,
    regraModo: cat.divisaoDiferente ? 'diferente_por_dia' : 'horas_totais',
    cargaHorariaTotal: Math.max(1, Math.min(1000, cat.cargaHorariaTotal)),
    percentualLimite: pct,
    cotaIsoladaPorDia: false,
    encontrosTotaisSemestre: encontrosTotais,
  };
}
