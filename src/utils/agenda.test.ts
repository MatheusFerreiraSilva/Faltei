import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCondensedAgendaGroups,
  countRealClassesUntilEvent,
  evaluateEveAbsence,
  matchesAgendaFilter,
} from './agenda';
import { parseStructuredCatalogInput, searchCatalogoDisciplinas } from './catalogImport';
import { isValidThemeMode, resolveEffectiveTheme } from './theme';
import {
  AvisoColetivo,
  CatalogoDisciplina,
  SemestreConfig,
  UserEvento,
  UserFalta,
  UserMateria,
} from '../types/domain';
import { CATALOGO_2026_2 } from '../data/seed2026_2';

const BASE_SEMESTRE: SemestreConfig = {
  id: '2026.2',
  nome: 'Medicina UNIRIO 2026.2',
  dataInicio: '2026-08-03',
  dataFim: '2026-12-05',
  feriados: [{ data: '2026-09-07', nome: 'Independência do Brasil' }],
};

const MAKE_MATERIA = (overrides: Partial<UserMateria> = {}): UserMateria => ({
  id: 'mat_anatomia',
  userId: 'u1',
  semestreId: '2026.2',
  nome: 'Anatomia Humana',
  periodo: '1',
  horarios: [
    { diaSemana: 1, horarioInicio: '08:00', horarioFim: '12:00', horas: 4 },
    { diaSemana: 3, horarioInicio: '08:00', horarioFim: '12:00', horas: 4 },
  ],
  regraModo: 'horas_totais',
  cargaHorariaTotal: 120,
  percentualLimite: 25,
  cotaIsoladaPorDia: false,
  ...overrides,
});

test('agenda: countRealClassesUntilEvent discounts holidays and sem_aula records', () => {
  const materia = MAKE_MATERIA();
  // Between 2026-09-01 (Tue) and 2026-09-14 (Mon):
  // Mondays: 2026-09-07 (holiday!), 2026-09-14 (class)
  // Wednesdays: 2026-09-02 (sem_aula!), 2026-09-09 (class)
  const faltas: UserFalta[] = [
    {
      id: 'f1',
      userId: 'u1',
      materiaId: materia.id,
      data: '2026-09-02',
      diaSemana: 3,
      horas: 4,
      tipo: 'sem_aula',
    },
  ];
  const count = countRealClassesUntilEvent({
    materia,
    todayStr: '2026-09-01',
    eventDate: '2026-09-14',
    semestreConfig: BASE_SEMESTRE,
    faltas,
  });
  assert.equal(count, 2);
});

test('agenda: evaluateEveAbsence indicates safe vs exceeded eve absence', () => {
  const materia = MAKE_MATERIA({ cargaHorariaTotal: 32, percentualLimite: 25 }); // limit 8h
  // Test safe on 2026-09-08 (Tue) -> eve is 2026-09-07 (Holiday)
  const holidayEve = evaluateEveAbsence({
    materia,
    eventDate: '2026-09-08',
    faltas: [],
    semestreConfig: BASE_SEMESTRE,
    todayStr: '2026-09-01',
  });
  assert.equal(holidayEve.canSkipEve, true);
  assert.equal(holidayEve.hasClassOnEve, false);

  // Test exceeded on 2026-09-15 (Tue) -> eve is 2026-09-14 (Mon, 4h class), when 6h already used
  const existingFaltas: UserFalta[] = [
    {
      id: 'f_prev',
      userId: 'u1',
      materiaId: materia.id,
      data: '2026-08-10',
      diaSemana: 1,
      horas: 6,
      tipo: 'falta',
    },
  ];
  const riskyEve = evaluateEveAbsence({
    materia,
    eventDate: '2026-09-15',
    faltas: existingFaltas,
    semestreConfig: BASE_SEMESTRE,
    todayStr: '2026-09-01',
  });
  assert.equal(riskyEve.hasClassOnEve, true);
  assert.equal(riskyEve.canSkipEve, false);
  assert.equal(riskyEve.statusAfter, 'ESTOURADO');
});

test('agenda: buildCondensedAgendaGroups includes only evaluative events and skips empty days', () => {
  const materia = MAKE_MATERIA();
  const eventos: UserEvento[] = [
    {
      id: 'e1',
      userId: 'u1',
      materiaId: materia.id,
      disciplinaNome: materia.nome,
      semestreId: '2026.2',
      data: '2026-09-10',
      tipo: 'prova',
      titulo: 'P1 Anatomia',
    },
    {
      id: 'e2',
      userId: 'u1',
      materiaId: materia.id,
      disciplinaNome: materia.nome,
      semestreId: '2026.2',
      data: '2026-09-11',
      tipo: 'sem_aula',
      titulo: 'Não deve entrar na agenda avaliativa',
    },
    {
      id: 'e3',
      userId: 'u1',
      materiaId: materia.id,
      disciplinaNome: materia.nome,
      semestreId: '2026.2',
      data: '2026-09-15',
      tipo: 'apresentacao',
      titulo: 'Apresentação Caso Clínico',
    },
  ];
  const avisos: AvisoColetivo[] = [
    {
      id: 'a1',
      disciplinaKey: 'anatomia-humana',
      disciplinaNome: materia.nome,
      semestreId: '2026.2',
      data: '2026-09-15',
      tipo: 'teste',
      mensagem: 'Teste rápido surpresa',
      autorUid: 'u2',
      autorNome: 'Ana',
      isOficial: false,
      confirmacoes: 3,
    },
    {
      id: 'a2',
      disciplinaKey: 'anatomia-humana',
      disciplinaNome: materia.nome,
      semestreId: '2026.2',
      data: '2026-09-12',
      tipo: 'mudanca_sala',
      mensagem: 'Ignorado na agenda condensada',
      autorUid: 'u2',
      autorNome: 'Ana',
      isOficial: false,
      confirmacoes: 1,
    },
  ];

  const groups = buildCondensedAgendaGroups({
    todayStr: '2026-09-10',
    semestreConfig: BASE_SEMESTRE,
    materias: [materia],
    faltas: [],
    eventos,
    avisosColetivos: avisos,
    filter: 'todos',
  });

  assert.equal(groups.length, 2);
  assert.equal(groups[0].data, '2026-09-10');
  assert.equal(groups[0].countdownLabel, 'HOJE');
  assert.equal(groups[1].data, '2026-09-15');
  assert.equal(groups[1].freeDaysGapFromPrev, 4);
  assert.equal(groups[1].items.length, 2);
  assert.equal(matchesAgendaFilter('teste', 'provas_testes'), true);
  assert.equal(matchesAgendaFilter('apresentacao', 'seminarios_apresentacoes'), true);
  assert.equal(matchesAgendaFilter('trabalho_grupo', 'trabalhos'), true);
});

test('catalogImport: searches 86 official 2026.2 subjects by query and weekday', () => {
  const allFound = searchCatalogoDisciplinas(CATALOGO_2026_2, {});
  assert.equal(allFound.length, 86);

  const neuro = searchCatalogoDisciplinas(CATALOGO_2026_2, { query: 'neuro' });
  assert.ok(neuro.length >= 1);
  assert.ok(neuro.some((c) => c.nome.toLowerCase().includes('neuro')));

  const optativas = searchCatalogoDisciplinas(CATALOGO_2026_2, { periodo: 'optativa' });
  assert.ok(optativas.length > 0);
  assert.ok(optativas.every((c) => c.periodo === 'optativa'));
});

test('catalogImport: parses JSON and CSV structured imports cleanly without local', () => {
  const csv = [
    'nome;periodo;cargaHorariaTotal;divisaoDiferente;horarios',
    'Cardiologia Clínica;5;90;false;1@08:00-10:00|3@08:00-10:00',
  ].join('\n');

  const parsedCsv = parseStructuredCatalogInput(csv, BASE_SEMESTRE);
  assert.equal(parsedCsv.disciplinas.length, 1);
  assert.equal(parsedCsv.disciplinas[0].nome, 'Cardiologia Clínica');
  assert.equal(parsedCsv.disciplinas[0].periodo, '5');
  assert.equal(parsedCsv.disciplinas[0].horarios.length, 2);
  assert.equal(parsedCsv.disciplinas[0].local, '');

  const jsonPayload = JSON.stringify({
    semestre: { ...BASE_SEMESTRE, id: '2027.1', nome: 'Medicina UNIRIO 2027.1' },
    disciplinas: [
      {
        id: 'med_2027_p1_bio',
        nome: 'Biologia Celular',
        periodo: '1',
        cargaHorariaTotal: 60,
        divisaoDiferente: false,
        horarios: [{ diaSemana: 2, horarioInicio: '08:00', horarioFim: '12:00', horas: 4 }],
      } satisfies Partial<CatalogoDisciplina>,
    ],
  });

  const parsedJson = parseStructuredCatalogInput(jsonPayload, BASE_SEMESTRE);
  assert.equal(parsedJson.semestre?.id, '2027.1');
  assert.equal(parsedJson.disciplinas[0].id, 'med_2027_p1_bio');
});

test('theme: resolves light/dark/system accurately', () => {
  assert.equal(isValidThemeMode('light'), true);
  assert.equal(isValidThemeMode('dark'), true);
  assert.equal(isValidThemeMode('system'), true);
  assert.equal(isValidThemeMode('midnight'), false);

  assert.equal(resolveEffectiveTheme('light', true), 'light');
  assert.equal(resolveEffectiveTheme('dark', false), 'dark');
  assert.equal(resolveEffectiveTheme('system', true), 'dark');
  assert.equal(resolveEffectiveTheme('system', false), 'light');
});
