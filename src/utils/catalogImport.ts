import {
  CatalogoDisciplina,
  DiaSemana,
  HorarioAula,
  PeriodoId,
  SemestreConfig,
} from '../types/domain';
import { normalizeBlocosFromHorarios } from './attendance';
import { slugifyDisciplinaNome } from './disciplinaKey';

const VALID_PERIODOS = new Set<PeriodoId>([
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  'optativa',
]);
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function normalizeSearchText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function searchCatalogoDisciplinas(
  catalogo: CatalogoDisciplina[],
  options: {
    query?: string;
    diaSemana?: DiaSemana | 'all';
    periodo?: PeriodoId | 'all';
  }
): CatalogoDisciplina[] {
  const normQuery = normalizeSearchText(options.query || '');
  const tokens = normQuery ? normQuery.split(' ').filter(Boolean) : [];
  const diaFilter = options.diaSemana ?? 'all';
  const periodoFilter = options.periodo ?? 'all';

  return catalogo.filter((cat) => {
    if (periodoFilter !== 'all' && cat.periodo !== periodoFilter) {
      return false;
    }
    if (
      diaFilter !== 'all' &&
      !cat.horarios.some((h) => h.diaSemana === diaFilter)
    ) {
      return false;
    }
    if (tokens.length > 0) {
      const hay = normalizeSearchText(
        `${cat.nome} ${cat.periodo === 'optativa' ? 'optativa' : `${cat.periodo} periodo`}`
      );
      return tokens.every((tok) => hay.includes(tok));
    }
    return true;
  });
}

function parsePeriodo(raw: unknown): PeriodoId {
  const str = String(raw || '').trim().toLowerCase();
  if (str === 'opt' || str === 'optativa') return 'optativa';
  if (VALID_PERIODOS.has(str as PeriodoId)) return str as PeriodoId;
  const numMatch = str.match(/^([1-8])/);
  if (numMatch && VALID_PERIODOS.has(numMatch[1] as PeriodoId)) {
    return numMatch[1] as PeriodoId;
  }
  return 'optativa';
}

function computeHoursBetween(startHm: string, endHm: string): number {
  const [sh, sm] = startHm.split(':').map(Number);
  const [eh, em] = endHm.split(':').map(Number);
  const diff = ((eh * 60 + em) - (sh * 60 + sm)) / 60;
  if (!Number.isFinite(diff) || diff <= 0) return 2;
  return Math.max(0.5, Math.min(16, Math.round(diff * 2) / 2));
}

function parseHorariosFromRaw(raw: unknown): HorarioAula[] {
  if (Array.isArray(raw)) {
    const parsed = raw
      .map((item): HorarioAula | null => {
        if (!item || typeof item !== 'object') return null;
        const rec = item as Record<string, unknown>;
        const dow = Number(rec.diaSemana);
        if (!Number.isInteger(dow) || dow < 1 || dow > 6) return null;
        const horarioInicio =
          typeof rec.horarioInicio === 'string' && TIME_RE.test(rec.horarioInicio.trim())
            ? rec.horarioInicio.trim()
            : '08:00';
        const horarioFim =
          typeof rec.horarioFim === 'string' && TIME_RE.test(rec.horarioFim.trim())
            ? rec.horarioFim.trim()
            : '10:00';
        const horasRaw = Number(rec.horas);
        const horas =
          Number.isFinite(horasRaw) && horasRaw >= 0.5 && horasRaw <= 16
            ? horasRaw
            : computeHoursBetween(horarioInicio, horarioFim);
        return {
          diaSemana: dow as DiaSemana,
          horarioInicio,
          horarioFim,
          horas,
          ...(typeof rec.modalidadeTag === 'string' && rec.modalidadeTag.trim()
            ? { modalidadeTag: rec.modalidadeTag.trim().slice(0, 60) }
            : {}),
        };
      })
      .filter((x): x is HorarioAula => x !== null);
    if (parsed.length > 0) return parsed;
  }

  if (typeof raw === 'string' && raw.trim()) {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        return parseHorariosFromRaw(JSON.parse(trimmed));
      } catch {
        // Fallback to compact slot parser
      }
    }
    // Compact syntax: "1@08:00-10:00|3@13:00-17:00" or "2 08:00-12:00"
    const parts = trimmed.split('|').map((p) => p.trim()).filter(Boolean);
    const parsed: HorarioAula[] = [];
    for (const part of parts) {
      const m = part.match(/^([1-6])\s*[@\s]\s*((?:[01]\d|2[0-3]):[0-5]\d)\s*-\s*((?:[01]\d|2[0-3]):[0-5]\d)/);
      if (m) {
        const dow = Number(m[1]) as DiaSemana;
        const inicio = m[2];
        const fim = m[3];
        parsed.push({
          diaSemana: dow,
          horarioInicio: inicio,
          horarioFim: fim,
          horas: computeHoursBetween(inicio, fim),
        });
      }
    }
    if (parsed.length > 0) return parsed;
  }

  return [];
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export interface ParsedStructuredCatalog {
  semestre?: SemestreConfig;
  disciplinas: CatalogoDisciplina[];
}

export function parseStructuredCatalogInput(
  rawText: string,
  fallbackSemestre: SemestreConfig
): ParsedStructuredCatalog {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Cole um conteúdo JSON ou CSV válido para importar.');
  }

  let rawSemestre: Partial<SemestreConfig> | undefined;
  let rawList: unknown[] = [];

  if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error('JSON malformado. Verifique vírgulas, aspas e colchetes.');
    }

    if (Array.isArray(parsed)) {
      rawList = parsed;
    } else if (parsed && typeof parsed === 'object') {
      const rec = parsed as Record<string, unknown>;
      if (rec.semestre && typeof rec.semestre === 'object') {
        rawSemestre = rec.semestre as Partial<SemestreConfig>;
      }
      if (Array.isArray(rec.disciplinas)) {
        rawList = rec.disciplinas;
      } else {
        throw new Error('Objeto JSON precisa conter o array "disciplinas".');
      }
    } else {
      throw new Error('Estrutura JSON inválida para o catálogo.');
    }
  } else {
    // Parse CSV with ',' or ';' delimiter
    const lines = trimmed
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      throw new Error(
        'CSV precisa ter cabeçalho e pelo menos 1 linha de disciplina (colunas: id,semestreId,nome,periodo,cargaHorariaTotal,divisaoDiferente,horarios).'
      );
    }
    const headerLine = lines[0];
    const delimiter =
      headerLine.split(';').length > headerLine.split(',').length ? ';' : ',';
    const headers = splitCsvLine(headerLine, delimiter).map((h) => h.toLowerCase());

    const idxNome = headers.findIndex((h) => h === 'nome' || h === 'disciplina');
    if (idxNome === -1) {
      throw new Error('CSV inválido: coluna obrigatória "nome" não encontrada.');
    }

    const idxId = headers.indexOf('id');
    const idxSem = headers.findIndex((h) => h === 'semestreid' || h === 'semestre');
    const idxPer = headers.indexOf('periodo');
    const idxCh = headers.findIndex(
      (h) => h === 'cargahorariatotal' || h === 'cargahoraria' || h === 'ch'
    );
    const idxDiv = headers.findIndex((h) => h === 'divisaodiferente' || h === 'divisao');
    const idxLocal = headers.findIndex((h) => h === 'local' || h === 'sala');
    const idxHor = headers.findIndex((h) => h === 'horarios' || h === 'horario');

    for (let i = 1; i < lines.length; i += 1) {
      const cols = splitCsvLine(lines[i], delimiter);
      const nome = (cols[idxNome] || '').trim();
      if (!nome) continue;
      rawList.push({
        id: idxId >= 0 ? cols[idxId] : '',
        semestreId: idxSem >= 0 ? cols[idxSem] : fallbackSemestre.id,
        nome,
        periodo: idxPer >= 0 ? cols[idxPer] : 'optativa',
        cargaHorariaTotal: idxCh >= 0 ? Number(cols[idxCh]) || 60 : 60,
        divisaoDiferente:
          idxDiv >= 0
            ? ['true', '1', 'sim', 'yes'].includes((cols[idxDiv] || '').toLowerCase())
            : false,
        local: idxLocal >= 0 ? cols[idxLocal] : '',
        horarios: idxHor >= 0 ? cols[idxHor] : '1@08:00-10:00',
      });
    }
  }

  let semestre: SemestreConfig | undefined;
  if (rawSemestre) {
    const semId = String(rawSemestre.id || fallbackSemestre.id).trim().slice(0, 32);
    const semNome = String(rawSemestre.nome || fallbackSemestre.nome).trim().slice(0, 120);
    const dataInicio =
      typeof rawSemestre.dataInicio === 'string' && DATE_RE.test(rawSemestre.dataInicio)
        ? rawSemestre.dataInicio
        : fallbackSemestre.dataInicio;
    const dataFim =
      typeof rawSemestre.dataFim === 'string' && DATE_RE.test(rawSemestre.dataFim)
        ? rawSemestre.dataFim
        : fallbackSemestre.dataFim;
    const feriados = Array.isArray(rawSemestre.feriados)
      ? rawSemestre.feriados
          .filter(
            (f): f is { data: string; nome: string } =>
              Boolean(f && typeof f === 'object' && DATE_RE.test(String((f as { data?: unknown }).data || '')))
          )
          .map((f) => ({ data: f.data, nome: String(f.nome || 'Feriado').slice(0, 120) }))
      : fallbackSemestre.feriados;

    semestre = {
      id: semId || fallbackSemestre.id,
      nome: semNome || fallbackSemestre.nome,
      dataInicio,
      dataFim,
      feriados,
    };
  }

  const targetSemId = semestre?.id || fallbackSemestre.id;
  const disciplinas: CatalogoDisciplina[] = rawList
    .map((item, idx): CatalogoDisciplina | null => {
      if (!item || typeof item !== 'object') return null;
      const rec = item as Record<string, unknown>;
      const nome = typeof rec.nome === 'string' ? rec.nome.trim().slice(0, 160) : '';
      if (nome.length < 2) return null;
      const local = typeof rec.local === 'string' ? rec.local.trim().slice(0, 160) : '';
      const periodo = parsePeriodo(rec.periodo);
      const rawHorarios = parseHorariosFromRaw(rec.horarios);
      const horarios: HorarioAula[] =
        rawHorarios.length > 0
          ? rawHorarios.slice(0, 7)
          : [{ diaSemana: 1, horarioInicio: '08:00', horarioFim: '10:00', horas: 2 }];

      const rawId = typeof rec.id === 'string' ? rec.id.trim() : '';
      const safeId = (
        rawId
          ? rawId.replace(/[^a-zA-Z0-9_-]/g, '_')
          : `unirio_${targetSemId.replace(/[^a-zA-Z0-9]/g, '_')}_p${periodo}_${slugifyDisciplinaNome(nome).replace(/-/g, '_')}_${idx + 1}`
      ).slice(0, 128);

      const cargaRaw = Number(rec.cargaHorariaTotal);
      const cargaHorariaTotal =
        Number.isFinite(cargaRaw) && cargaRaw >= 1 && cargaRaw <= 1000
          ? Math.round(cargaRaw)
          : 60;

      const divisaoDiferente =
        Boolean(rec.divisaoDiferente) ||
        new Set(horarios.map((h) => h.horas)).size > 1;

      return {
        id: safeId,
        semestreId:
          typeof rec.semestreId === 'string' && rec.semestreId.trim()
            ? rec.semestreId.trim().slice(0, 32)
            : targetSemId,
        nome,
        local,
        periodo,
        horarios,
        blocosAula: normalizeBlocosFromHorarios(horarios, local, safeId),
        divisaoDiferente,
        cargaHorariaTotal,
      };
    })
    .filter((d): d is CatalogoDisciplina => d !== null);

  if (disciplinas.length === 0) {
    throw new Error('Nenhuma disciplina válida encontrada no arquivo/texto importado.');
  }

  return {
    ...(semestre ? { semestre } : {}),
    disciplinas,
  };
}
