import {
  DiaSemana,
  FaltaDetalheTipo,
  FaltaTipo,
  UserFalta,
} from '../types/domain';

export interface RecordFaltaParams {
  materiaId: string;
  data: string;
  diaSemana: DiaSemana;
  horas: number;
  tipo: FaltaTipo;
  tipoFalta?: FaltaDetalheTipo;
  horasAbatidas?: number;
  blocoId?: string;
  observacao?: string;
}

export interface FaltaRecordPlan {
  /** Registro final. Reaproveita o id de um registro já existente no mesmo dia e bloco. */
  falta: UserFalta;
  /** `true` quando já havia registro para o mesmo dia e bloco. */
  isUpdate: boolean;
  /** Registros do mesmo dia que conflitam (dia inteiro x por turno) e devem sair. */
  removeIds: string[];
  /** Lista completa após a mudança. */
  next: UserFalta[];
  /** Novo voto de "sem aula" do usuário para o dia, ou `null` se não mudou. */
  semAulaVote: boolean | null;
}

const MAX_ID_LENGTH = 128;

function hashText(text: string): string {
  let h = 5381;
  for (let i = 0; i < text.length; i += 1) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

/** Mesma matéria, data e bloco geram sempre o mesmo id, então repetir a gravação não duplica. */
export function buildFaltaId(materiaId: string, data: string, blocoId?: string): string {
  const raw = `flt_${materiaId}_${data}_${blocoId || 'dia'}`;
  const safe = raw.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (safe === raw && safe.length <= MAX_ID_LENGTH) return safe;
  const suffix = `_${hashText(raw)}`;
  return `${safe.slice(0, MAX_ID_LENGTH - suffix.length)}${suffix}`;
}

export function planFaltaRecord(
  faltas: UserFalta[],
  params: RecordFaltaParams,
  userId: string
): FaltaRecordPlan {
  const horas = Math.max(
    0.5,
    Math.min(24, Number(params.horasAbatidas ?? params.horas) || 0.5)
  );
  const blocoId = params.blocoId?.trim().slice(0, 128) || undefined;
  const observacao = params.observacao?.slice(0, 240);

  const sameDay = faltas.filter(
    (f) => f.materiaId === params.materiaId && f.data === params.data
  );
  const existing = sameDay.find((f) => (blocoId ? f.blocoId === blocoId : !f.blocoId));
  const removeIds = sameDay
    .filter((f) => (blocoId ? !f.blocoId : Boolean(f.blocoId)))
    .map((f) => f.id);

  const falta: UserFalta = {
    ...(existing || {
      id: buildFaltaId(params.materiaId, params.data, blocoId),
      userId,
      materiaId: params.materiaId,
      data: params.data,
      diaSemana: params.diaSemana,
    }),
    tipo: params.tipo,
    horas,
    horasAbatidas: horas,
    tipoFalta: params.tipoFalta || 'dia_completo',
    ...(blocoId ? { blocoId } : {}),
    ...(observacao ? { observacao } : {}),
  };

  const removed = new Set(removeIds);
  const kept = faltas.filter((f) => !removed.has(f.id));
  const next = existing
    ? kept.map((f) => (f.id === existing.id ? falta : f))
    : [...kept, falta];

  const isSemAulaNoDia = (list: UserFalta[]) =>
    list.some(
      (f) =>
        f.materiaId === params.materiaId && f.data === params.data && f.tipo === 'sem_aula'
    );
  const before = isSemAulaNoDia(faltas);
  const after = isSemAulaNoDia(next);

  return {
    falta,
    isUpdate: Boolean(existing),
    removeIds,
    next,
    semAulaVote: before === after ? null : after,
  };
}
