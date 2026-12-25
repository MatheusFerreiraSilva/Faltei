import test from 'node:test';
import assert from 'node:assert/strict';
import { SEMESTRE_2026_2 as SEM } from '../data/seed2026_2';
import { FaltaTipo, UserFalta, UserMateria } from '../types/domain';
import {
  calculateMateriaStats,
  getComicAlertByStatus,
  getDynamicHeroGreeting,
  simulateAbsenceRange,
} from './attendance';
import { parseAndValidateBackupJson, serializeBackupPayload } from './backup';
import {
  descreverRegra,
  formatarSaldo,
  precisaConferirDuasHoras,
  regraValida,
  sugerirLimiteFaltas,
} from './regra';
import { diaSemAula, momentoDoSemestre, proximaAula, separarPorSemestre } from './semestre';

const materia: UserMateria = {
  id: 'm',
  userId: 'u',
  semestreId: '2026.2',
  nome: 'Bioética',
  periodo: '1',
  horarios: [{ diaSemana: 5, horarioInicio: '08:00', horarioFim: '10:00', horas: 2 }],
  regraModo: 'horas_totais',
  cargaHorariaTotal: 64,
  percentualLimite: 25,
  cotaIsoladaPorDia: false,
};
const fixa: UserMateria = { ...materia, regraModo: 'limite_fixo', limiteFaltas: 3, horasSemanais: 2 };
const SEXTAS = ['2026-09-04', '2026-09-11', '2026-09-18', '2026-09-25', '2026-10-02'];
const falta = (data: string, horas = 2, tipo: FaltaTipo = 'falta', id = data): UserFalta => ({
  id: `${id}_${tipo}`,
  userId: 'u',
  materiaId: 'm',
  data,
  diaSemana: 5,
  horas,
  tipo,
});
const calc = (m: UserMateria, f: UserFalta[], hoje = '2026-10-20') =>
  calculateMateriaStats(m, f, SEM, hoje);

test('Aula cancelada não diminui o limite nem conta falta, em todos os modos', () => {
  const canceladas = SEXTAS.map((d) => falta(d, 2, 'sem_aula'));
  const modos: UserMateria[] = [
    materia,
    { ...materia, regraModo: 'diferente_por_dia', cotaIsoladaPorDia: true },
    { ...materia, regraModo: 'por_encontros', encontrosTotaisSemestre: 16 },
    fixa,
  ];
  for (const m of modos) {
    const antes = calc(m, []);
    const depois = calc(m, canceladas);
    assert.equal(depois.limiteTotal, antes.limiteTotal, m.regraModo);
    assert.equal(depois.restanteLivre, antes.restanteLivre, m.regraModo);
    assert.equal(depois.consumidoTotal, 0, m.regraModo);
    assert.deepEqual(
      depois.subCotasPorDia.map((s) => s.limiteHoras),
      antes.subCotasPorDia.map((s) => s.limiteHoras)
    );
  }
  // O caso que antes virava ESTOURADO: 12h de falta e 16h canceladas em 64h.
  const seisFaltas = SEXTAS.map((d) => falta(d, 2.4));
  const s = calc(materia, [...seisFaltas, falta('2026-10-09', 16, 'sem_aula')]);
  assert.equal(s.limiteTotal, 16);
  assert.equal(s.restanteLivre, 4);
  assert.notEqual(s.status, 'ESTOURADO');
});

test('Número de faltas: 2h por semana, só pode faltar 3 vezes', () => {
  const estados = [0, 1, 2, 3, 4].map((n) => calc(fixa, SEXTAS.slice(0, n).map((d) => falta(d))));
  assert.deepEqual(estados.map((s) => s.restanteLivre), [3, 2, 1, 0, 0]);
  assert.deepEqual(
    estados.map((s) => s.status),
    ['SEGURO', 'SEGURO', 'CRÍTICO', 'CRÍTICO', 'ESTOURADO']
  );
  assert.equal(estados[4].excedidoPor, 1);
  assert.equal(estados[0].unidade, 'encontros');
  assert.match(estados[2].traducaoHumana, /1 falta\b/);
});

test('Número de faltas: turnos do mesmo dia valem uma falta; programada também conta', () => {
  const s = calc(fixa, [
    falta(SEXTAS[0], 1, 'falta', 'manha'),
    falta(SEXTAS[0], 1, 'falta', 'tarde'),
    falta('2026-11-06', 2, 'programada'),
  ]);
  assert.equal(s.consumidoConfirmado, 1);
  assert.equal(s.consumidoProgramado, 1);
  assert.equal(s.restanteLivre, 1);
  // Um turno faltado e outro programado no mesmo dia continuam sendo um dia só.
  const misto = calc(fixa, [
    falta(SEXTAS[0], 1, 'falta', 'manha'),
    falta(SEXTAS[0], 1, 'programada', 'tarde'),
  ]);
  assert.equal(misto.consumidoTotal, 1);
});

test('Limite zero e limite ausente não quebram o cálculo', () => {
  for (const m of [{ ...fixa, limiteFaltas: 0 }, { ...fixa, limiteFaltas: undefined }]) {
    const s = calc(m, []);
    assert.equal(s.limiteTotal, 0);
    assert.notEqual(s.status, 'ESTOURADO');
    assert.equal(calc(m, [falta(SEXTAS[0])]).status, 'ESTOURADO');
  }
});

test('Uma só régua: atenção em 60%, crítico em 85% ou na última aula', () => {
  const m = { ...materia, cargaHorariaTotal: 400 }; // limite 100h
  const em = (h: number) => calc(m, [falta(SEXTAS[0], h)]);
  for (const [h, status] of [[59, 'SEGURO'], [60, 'ATENÇÃO'], [84, 'ATENÇÃO'], [85, 'CRÍTICO'], [100, 'CRÍTICO'], [101, 'ESTOURADO']] as const) {
    const s = em(h);
    assert.equal(s.status, status, `${h}%`);
    assert.equal(s.zonaAmarela, status === 'ATENÇÃO');
    assert.equal(s.zonaCriticaTerracota, status === 'CRÍTICO' || status === 'ESTOURADO');
  }
});

test('O texto nunca contradiz o saldo', () => {
  assert.doesNotMatch(getComicAlertByStatus('CRÍTICO', 1), /já era/);
  assert.match(getComicAlertByStatus('CRÍTICO', 1), /mais 1/);
  assert.doesNotMatch(getComicAlertByStatus('SEGURO', 1), /folgado|dormir/i);
  assert.doesNotMatch(getComicAlertByStatus('SEGURO', 0), /folgado|dormir/i);
  // Sexta-feira com matéria crítica não pode comemorar saldo positivo.
  const critica = calc(fixa, SEXTAS.slice(0, 3).map((d) => falta(d)));
  assert.doesNotMatch(getDynamicHeroGreeting([critica], [], SEM, '2026-10-16').headline, /saldo positivo/);
});

test('O app sabe quando não há aula', () => {
  assert.equal(momentoDoSemestre(SEM, '2026-08-16'), 'antes');
  assert.equal(momentoDoSemestre(SEM, '2026-08-17'), 'aulas');
  assert.equal(momentoDoSemestre(SEM, '2026-12-11'), 'aulas');
  assert.equal(momentoDoSemestre(SEM, '2026-12-12'), 'encerrado');
  assert.equal(diaSemAula('2026-12-25', SEM)?.motivo, 'encerrado');
  assert.equal(diaSemAula('2026-09-07', SEM)?.motivo, 'feriado');
  assert.equal(diaSemAula('2026-09-06', SEM)?.motivo, 'domingo');
  assert.equal(diaSemAula('2026-09-04', SEM), null);
  assert.match(getDynamicHeroGreeting([], [], SEM, '2026-12-25').headline, /acabou/);
});

test('Próxima aula pula feriado, domingo e fim de semestre', () => {
  const segunda = { nome: 'Anatomia', horarios: [{ ...materia.horarios[0], diaSemana: 1 as const }] };
  // 07/09 é feriado, numa segunda.
  assert.equal(proximaAula([segunda], SEM, '2026-09-04')?.data, '2026-09-14');
  assert.equal(proximaAula([segunda, materia], SEM, '2026-09-04')?.data, '2026-09-11');
  assert.equal(proximaAula([segunda], SEM, '2026-07-01')?.data, SEM.dataInicio);
  assert.equal(proximaAula([materia], SEM, '2026-12-11'), null);
  assert.equal(proximaAula([], SEM, '2026-09-04'), null);
});

test('Simulador não conta aula fora do semestre e explica o motivo', () => {
  const ferias = simulateAbsenceRange([materia], [], SEM, '2026-12-18', '2026-12-25', '2026-12-10');
  assert.equal(ferias.totalFaltasAGerar, 0);
  assert.match(ferias.vereditoTexto, /terminaram em 11\/12/);
  // Intervalo que atravessa o fim: só a última sexta letiva entra.
  const borda = simulateAbsenceRange([materia], [], SEM, '2026-12-11', '2026-12-18', '2026-12-10');
  assert.equal(borda.totalFaltasAGerar, 1);
  const feriado = simulateAbsenceRange([materia], [], SEM, '2026-11-20', '2026-11-20', '2026-11-18');
  assert.match(feriado.vereditoTexto, /Zumbi/);
  const unidade = simulateAbsenceRange(
    [{ ...fixa, limiteFaltas: 0 }], [], SEM, '2026-11-27', '2026-11-27', '2026-11-18'
  );
  assert.match(unidade.vereditoTexto, /por 1 falta\b/);
});

test('Frase da regra, sugestão e aviso das matérias de 2h', () => {
  assert.equal(descreverRegra(materia), 'Posso faltar 25% de 64h');
  assert.equal(descreverRegra(fixa), '2h por semana, posso faltar 3 vezes');
  assert.equal(sugerirLimiteFaltas(materia.horarios), 3);
  assert.equal(sugerirLimiteFaltas([...materia.horarios, { ...materia.horarios[0], diaSemana: 2 }]), 7);
  assert.equal(precisaConferirDuasHoras({ ...materia, cargaHorariaTotal: 32 }), true);
  assert.equal(precisaConferirDuasHoras({ ...materia, cargaHorariaTotal: 30 }), false);
  assert.equal(precisaConferirDuasHoras(fixa), false);
  assert.equal(formatarSaldo(1, 'encontros'), '1 falta');
  assert.equal(formatarSaldo(2.5, 'h'), '2,5h');
  assert.equal(regraValida(fixa), true);
  assert.equal(regraValida({ ...fixa, limiteFaltas: 2.5 }), false);
  assert.equal(regraValida({ ...materia, percentualLimite: 0 }), false);
});

test('Virada de semestre separa as matérias sem perder nenhuma', () => {
  const nova = { ...materia, id: 'm2', semestreId: '2027.1' };
  const { atuais, anteriores } = separarPorSemestre([materia, nova], '2027.1');
  assert.deepEqual(atuais.map((m) => m.id), ['m2']);
  assert.deepEqual(anteriores.map((m) => m.id), ['m']);
});

test('Backup leva e traz o modelo por número de faltas', () => {
  const texto = JSON.stringify(
    serializeBackupPayload({
      semestre: SEM,
      profile: null,
      displayName: 'Teste',
      materias: [fixa],
      faltas: [falta(SEXTAS[0])],
      eventos: [],
    })
  );
  const volta = parseAndValidateBackupJson(texto, { targetUserId: 'x', defaultSemestreId: '2026.2' });
  assert.equal(volta.materias[0].regraModo, 'limite_fixo');
  assert.equal(volta.materias[0].limiteFaltas, 3);
  assert.equal(volta.materias[0].horasSemanais, 2);
  assert.equal(volta.faltas.length, 1);
});
