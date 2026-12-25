import { CATALOGO_2026_2, SEMESTRE_2026_2 } from '../data/seed2026_2';
import {
  AvisoColetivo,
  DisciplinaComunidade,
  SemAulaConsenso,
  UserEvento,
  UserFalta,
  UserMateria,
} from '../types/domain';
import { addDaysIso } from '../utils/attendance';
import { buildSemAulaConsensoId, resolveDisciplinaKey } from '../utils/disciplinaKey';
import { LocalStateSnapshot, readLocalState, writeLocalState } from './localState';
import { buildMateriaFromCatalogo } from './materiaFactory';

export const EMPTY_SNAPSHOT: LocalStateSnapshot = { materias: [], faltas: [] };

function buildComunidadeFromMaterias(
  materias: UserMateria[]
): Record<string, DisciplinaComunidade> {
  const builtMap: Record<string, DisciplinaComunidade> = {};
  for (const m of materias) {
    const key = resolveDisciplinaKey(m);
    if (!builtMap[key]) {
      builtMap[key] = {
        key,
        semestreId: m.semestreId,
        nome: m.nome,
        ...(m.catalogoId ? { catalogoId: m.catalogoId } : {}),
        inscritosCount: 1,
      };
    }
  }
  return builtMap;
}

/** Dados de exemplo do 4º período, usados por `?autostart=1`. */
function buildDemoSnapshot(todayStr: string): LocalStateSnapshot {
  const p4 = CATALOGO_2026_2.filter((d) => d.periodo === '4').map((cat) => ({
    ...buildMateriaFromCatalogo(cat, 'local_preview', SEMESTRE_2026_2),
  }));
  const farmaco = p4.find((m) => m.nome.includes('Farmacologia'));
  const psico = p4.find((m) => m.nome.includes('Psicologia'));
  const sampleFaltas: UserFalta[] = [];
  if (farmaco) {
    sampleFaltas.push(
      {
        id: 'prev_f1',
        userId: 'local_preview',
        materiaId: farmaco.id,
        data: '2026-09-08',
        diaSemana: 2,
        horas: 4,
        tipo: 'falta',
      },
      {
        id: 'prev_f2',
        userId: 'local_preview',
        materiaId: farmaco.id,
        data: '2026-09-22',
        diaSemana: 2,
        horas: 4,
        tipo: 'falta',
      },
      {
        id: 'prev_f3',
        userId: 'local_preview',
        materiaId: farmaco.id,
        data: '2026-10-06',
        diaSemana: 2,
        horas: 4,
        tipo: 'falta',
      }
    );
  }
  if (psico) {
    sampleFaltas.push({
      id: 'prev_f4',
      userId: 'local_preview',
      materiaId: psico.id,
      data: '2026-09-21',
      diaSemana: 1,
      horas: 4,
      tipo: 'falta',
    });
  }
  const previewComunidade: Record<string, DisciplinaComunidade> = {};
  for (const m of p4) {
    const key = resolveDisciplinaKey(m);
    previewComunidade[key] = {
      key,
      semestreId: SEMESTRE_2026_2.id,
      nome: m.nome,
      ...(m.catalogoId ? { catalogoId: m.catalogoId } : {}),
      inscritosCount: m.nome.includes('Psicologia') ? 14 : 9,
    };
  }
  const todayDow = new Date(`${todayStr}T12:00:00Z`).getUTCDay();
  const todayScheduledMat =
    p4.find((m) => m.horarios.some((h) => h.diaSemana === todayDow)) || psico;

  const previewAvisos: AvisoColetivo[] = todayScheduledMat
    ? [
        {
          id: 'prev_av1',
          disciplinaKey: resolveDisciplinaKey(todayScheduledMat),
          disciplinaNome: todayScheduledMat.nome,
          semestreId: SEMESTRE_2026_2.id,
          data: todayStr,
          tipo: 'mudanca_sala',
          mensagem: 'Aula transferida para o Anfiteatro Geral (4º andar HUGG).',
          autorUid: 'preview_peer',
          autorNome: 'Representante 4ºP',
          isOficial: false,
          confirmacoes: 5,
        },
      ]
    : [];

  const semiologia = p4.find((m) => m.nome.includes('Semiologia'));
  const anatoPat = p4.find((m) => m.nome.includes('Anatomia Patológica'));
  const previewEventos: UserEvento[] = [];
  if (farmaco) {
    previewEventos.push({
      id: 'prev_ev1',
      userId: 'local_preview',
      materiaId: farmaco.id,
      disciplinaKey: resolveDisciplinaKey(farmaco),
      disciplinaNome: farmaco.nome,
      semestreId: SEMESTRE_2026_2.id,
      data: addDaysIso(todayStr, 1),
      tipo: 'prova',
      titulo: 'P2 — Farmacologia Autonômica e Cardiovascular',
      detalhes: 'Anfiteatro da Farmacologia · Conteúdo das aulas 08 a 14',
      horario: '08:00',
    });
  }
  if (semiologia) {
    previewEventos.push({
      id: 'prev_ev2',
      userId: 'local_preview',
      materiaId: semiologia.id,
      disciplinaKey: resolveDisciplinaKey(semiologia),
      disciplinaNome: semiologia.nome,
      semestreId: SEMESTRE_2026_2.id,
      data: addDaysIso(todayStr, 2),
      tipo: 'trabalho_grupo',
      titulo: 'Discussão de caso clínico no HUGG',
      grupo: 'Grupo 2 (Ana, Lucas, Mateus)',
      horario: '13:30',
    });
  }
  if (anatoPat) {
    previewEventos.push({
      id: 'prev_ev3',
      userId: 'local_preview',
      materiaId: anatoPat.id,
      disciplinaKey: resolveDisciplinaKey(anatoPat),
      disciplinaNome: anatoPat.nome,
      semestreId: SEMESTRE_2026_2.id,
      data: addDaysIso(todayStr, 4),
      tipo: 'seminario',
      titulo: 'Seminário de Neoplasias e Inflamação Crônica',
      detalhes: 'Apresentação oral de 15 min por equipe',
      horario: '10:00',
    });
  }

  const previewSemAulaConsenso: Record<string, SemAulaConsenso> = {};
  if (todayScheduledMat) {
    const targetKey = resolveDisciplinaKey(todayScheduledMat);
    const cId = buildSemAulaConsensoId(SEMESTRE_2026_2.id, targetKey, todayStr);
    previewSemAulaConsenso[cId] = {
      id: cId,
      disciplinaKey: targetKey,
      disciplinaNome: todayScheduledMat.nome,
      semestreId: SEMESTRE_2026_2.id,
      data: todayStr,
      votosCount: 5,
      ultimoAutorNome: 'Ana Clara',
      votedByMe: false,
    };
  }

  return {
    materias: p4,
    faltas: sampleFaltas,
    eventos: previewEventos,
    comunidadeMap: previewComunidade,
    semAulaConsensoMap: previewSemAulaConsenso,
    avisosColetivos: previewAvisos,
    confirmedAvisoIds: [],
  };
}

function isAutostart(): boolean {
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

/** Estado inicial do modo local: o que está salvo, a demonstração ou uma grade vazia. */
export function loadPreviewSnapshot(todayStr: string): LocalStateSnapshot {
  const stored = readLocalState();
  if (stored && stored.materias.length > 0) {
    return {
      ...stored,
      periodoAtual: stored.periodoAtual || '4',
      comunidadeMap: stored.comunidadeMap || buildComunidadeFromMaterias(stored.materias),
    };
  }

  const profile = {
    displayName: stored?.displayName || 'Estudante',
    periodoAtual: stored?.periodoAtual,
    percentualPadrao: stored?.percentualPadrao || 25,
  };
  if (!isAutostart()) return { ...EMPTY_SNAPSHOT, ...profile };

  const demo: LocalStateSnapshot = {
    ...buildDemoSnapshot(todayStr),
    ...profile,
    periodoAtual: profile.periodoAtual || '4',
  };
  writeLocalState(demo);
  return demo;
}
