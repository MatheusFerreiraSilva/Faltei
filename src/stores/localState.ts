import {
  AvisoColetivo,
  CatalogoDisciplina,
  DisciplinaComunidade,
  NotificationPreferences,
  PeriodoId,
  Planejamento,
  SemAulaConsenso,
  SemestreConfig,
  UserEvento,
  UserFalta,
  UserMateria,
} from '../types/domain';

const LOCAL_STORAGE_KEY = 'faltei_preview_state_v1';

export interface LocalStateSnapshot {
  materias: UserMateria[];
  faltas: UserFalta[];
  eventos?: UserEvento[];
  semestre?: SemestreConfig;
  catalogo?: CatalogoDisciplina[];
  comunidadeMap?: Record<string, DisciplinaComunidade>;
  avisosColetivos?: AvisoColetivo[];
  confirmedAvisoIds?: string[];
  semAulaConsensoMap?: Record<string, SemAulaConsenso>;
  displayName?: string;
  periodoAtual?: PeriodoId;
  percentualPadrao?: number;
  notificationPrefs?: NotificationPreferences;
  planejamento?: Planejamento;
  migratedToCloudUid?: string;
}

export function readLocalState(): LocalStateSnapshot | null {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LocalStateSnapshot;
  } catch {
    return null;
  }
}

export function writeLocalState(state: LocalStateSnapshot) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues in preview
  }
}

/** Grava só os campos informados e preserva o restante do estado salvo no aparelho. */
export function patchLocalState(patch: Partial<LocalStateSnapshot>) {
  const stored = readLocalState() || { materias: [], faltas: [] };
  writeLocalState({ ...stored, ...patch });
}
