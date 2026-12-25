import assert from 'node:assert/strict';
import test from 'node:test';
import { UserFalta } from '../types/domain';
import { buildFaltaId, planFaltaRecord, RecordFaltaParams } from './faltaRecord';

const base: RecordFaltaParams = {
  materiaId: 'mat_1',
  data: '2026-10-13',
  diaSemana: 2,
  horas: 4,
  tipo: 'falta',
};

test('id é determinístico, respeita as regras do Firestore e diferencia dia e bloco', () => {
  const id = buildFaltaId('mat_1', '2026-10-13');
  assert.equal(id, buildFaltaId('mat_1', '2026-10-13'));
  assert.notEqual(id, buildFaltaId('mat_1', '2026-10-13', 'manha'));
  assert.notEqual(id, buildFaltaId('mat_1', '2026-10-14'));

  const longo = 'x'.repeat(128);
  const a = buildFaltaId(longo, '2026-10-13', 'manhã');
  const b = buildFaltaId(longo, '2026-10-14', 'manhã');
  for (const v of [id, a, b]) {
    assert.match(v, /^[a-zA-Z0-9._-]+$/);
    assert.ok(v.length <= 128);
  }
  assert.notEqual(a, b);
  assert.notEqual(buildFaltaId('m', '2026-10-13', 'manhã'), buildFaltaId('m', '2026-10-13', 'manhõ'));
});

test('dois toques com a lista ainda desatualizada geram o mesmo registro', () => {
  const primeiro = planFaltaRecord([], base, 'u1');
  const segundo = planFaltaRecord([], base, 'u1');
  assert.equal(primeiro.falta.id, segundo.falta.id);

  const depois = planFaltaRecord(primeiro.next, base, 'u1');
  assert.equal(depois.isUpdate, true);
  assert.equal(depois.next.length, 1);
});

test('reaproveita registros antigos com id aleatório', () => {
  const antigo: UserFalta = {
    id: 'flt_1700000000_abc',
    userId: 'u1',
    materiaId: 'mat_1',
    data: '2026-10-13',
    diaSemana: 2,
    horas: 2,
    tipo: 'programada',
    observacao: 'nota',
  };
  const plano = planFaltaRecord([antigo], base, 'u1');
  assert.equal(plano.falta.id, antigo.id);
  assert.equal(plano.falta.horas, 4);
  assert.equal(plano.falta.tipo, 'falta');
  assert.equal(plano.falta.observacao, 'nota');
  assert.equal(plano.next.length, 1);
});

test('dia inteiro e por turno se substituem; turnos diferentes convivem', () => {
  const dia = planFaltaRecord([], base, 'u1').next;
  const manha = planFaltaRecord(dia, { ...base, horas: 2, blocoId: 'manha' }, 'u1');
  assert.deepEqual(manha.removeIds, [dia[0].id]);
  assert.equal(manha.next.length, 1);

  const tarde = planFaltaRecord(manha.next, { ...base, horas: 2, blocoId: 'tarde' }, 'u1');
  assert.deepEqual(tarde.removeIds, []);
  assert.equal(tarde.next.length, 2);

  const voltaDia = planFaltaRecord(tarde.next, base, 'u1');
  assert.equal(voltaDia.removeIds.length, 2);
  assert.equal(voltaDia.next.length, 1);
});

test('voto de sem aula só muda quando o estado do dia muda', () => {
  const falta = planFaltaRecord([], base, 'u1');
  assert.equal(falta.semAulaVote, null);
  const semAula = planFaltaRecord(falta.next, { ...base, tipo: 'sem_aula' }, 'u1');
  assert.equal(semAula.semAulaVote, true);
  assert.equal(planFaltaRecord(semAula.next, { ...base, tipo: 'sem_aula' }, 'u1').semAulaVote, null);
  assert.equal(planFaltaRecord(semAula.next, base, 'u1').semAulaVote, false);
});

test('horas ficam entre 0,5 e 24 e horasAbatidas tem prioridade', () => {
  assert.equal(planFaltaRecord([], { ...base, horas: 0 }, 'u1').falta.horas, 0.5);
  assert.equal(planFaltaRecord([], { ...base, horas: 99 }, 'u1').falta.horas, 24);
  assert.equal(planFaltaRecord([], { ...base, horasAbatidas: 1 }, 'u1').falta.horas, 1);
});
