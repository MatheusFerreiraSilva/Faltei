import assert from 'node:assert/strict';
import test from 'node:test';
import { CATALOGO_2026_2 as catalogo, SEMESTRE_2026_2 as semestre } from '../data/seed2026_2';
import { avisoVale, checar, erroDaDisciplina, erroDoSemestre, proximoId, rascunhoDoProximo } from './administracao';

test('o próximo semestre já vem com datas válidas do calendário oficial', () => {
  assert.equal(proximoId('2026.2'), '2027.1');
  assert.equal(proximoId('2027.1'), '2027.2');
  for (const s of [semestre, rascunhoDoProximo(semestre), rascunhoDoProximo({ ...semestre, id: '2027.1' })])
    assert.equal(erroDoSemestre(s), null, s.id);
  assert.match(erroDoSemestre(rascunhoDoProximo({ ...semestre, id: '2027.2' }))!, /primeiro e o último/);
});

test('semestre com data trocada, curto ou feriado de fora não é publicado', () => {
  assert.match(erroDoSemestre({ ...semestre, dataFim: '2026-01-01' })!, /depois do primeiro/);
  assert.match(erroDoSemestre({ ...semestre, dataFim: '2026-08-30' })!, /2 e 6 meses/);
  assert.match(erroDoSemestre({ ...semestre, feriados: [{ data: '2027-01-01', nome: 'Ano Novo' }] })!, /fora do semestre/);
});

test('matéria do catálogo precisa de nome único, carga e horário coerente', () => {
  const m = catalogo[0];
  assert.equal(erroDaDisciplina(m, catalogo), null);
  assert.match(erroDaDisciplina({ ...m, id: 'nova' }, catalogo)!, /Já existe/);
  assert.match(erroDaDisciplina({ ...m, horarios: [{ ...m.horarios[0], horarioFim: '00:00' }] }, catalogo)!, /fim vem depois/);
});

test('avisa o administrador quando o semestre acabou', () => {
  assert.equal(checar(semestre, catalogo, '2026-11-18')[0].ok, true);
  const [primeira] = checar(semestre, catalogo, '2026-12-25');
  assert.equal(primeira.ok, false);
  assert.match(primeira.texto, /2027\.1/);
  assert.equal(checar({ ...semestre, id: '2027.1' }, catalogo, '2026-11-18')[1].ok, false);
});

test('aviso geral some depois da data', () => {
  const a = { id: 'a', texto: 'Inscrição aberta', ate: '2027-01-21' };
  assert.equal(avisoVale(a, '2027-01-21'), true);
  assert.equal(avisoVale(a, '2027-01-22'), false);
  assert.equal(avisoVale(null, '2027-01-01'), false);
});
