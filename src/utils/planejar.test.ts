import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FLUXOGRAMA } from '../data/fluxograma';
import { CATALOGO_2026_2 as CAT } from '../data/seed2026_2';
import { parseAndValidateBackupJson } from './backup';
import {
  cabem,
  chaveDe,
  choques,
  destrava,
  diasLivres,
  fotoDe,
  lerPlano,
  mudaram,
  planoVigente,
  preRequisitos,
  proximoSemestre,
  sinaisDe,
} from './planejar';

const m = (nome: string) => {
  const c = CAT.find((x) => x.nome === nome);
  assert.ok(c, nome);
  return c;
};
const obrigatorias = CAT.filter((c) => c.periodo !== 'optativa');
const chaves = (...nomes: string[]) => new Set(nomes.map((nome) => chaveDe({ nome })));
const nada = { feitas: new Set<string>(), cursando: new Set<string>(), escolhidas: [] };

test('o fluxograma cobre as 70 matérias obrigatórias, uma vez cada', () => {
  const nomes = FLUXOGRAMA.flatMap(([, n]) => n);
  assert.equal(new Set(nomes).size, nomes.length);
  assert.deepEqual([...nomes].sort(), obrigatorias.map((c) => c.nome).sort());
  assert.deepEqual(FLUXOGRAMA.map(([n]) => n), Array.from({ length: 69 }, (_, i) => i + 1));
});

test('todo pré-requisito vem de um período anterior', () => {
  const periodo = (n: number) => Math.max(...FLUXOGRAMA[n - 1][1].map((nome) => Number(m(nome).periodo)));
  for (const [n, , pede] of FLUXOGRAMA)
    for (const p of pede) {
      // Neonatologia pede Criança e Adolescente II, do período logo antes.
      assert.ok(periodo(p) < periodo(n), `${n} pede ${p}`);
    }
});

test('cada pré-requisito da tabela vira sinal quando falta e some quando a pessoa passa', () => {
  for (const [, nomes, pede] of FLUXOGRAMA)
    for (const nome of nomes) {
      const exigidas = pede.flatMap((n) => FLUXOGRAMA[n - 1][1]);
      assert.deepEqual(preRequisitos(chaveDe({ nome })), exigidas);
      assert.deepEqual(sinaisDe(m(nome), { ...nada, feitas: chaves(...exigidas) }), []);
      for (const uma of exigidas) {
        const resto = exigidas.filter((x) => x !== uma);
        assert.deepEqual(sinaisDe(m(nome), { ...nada, feitas: chaves(...resto) }), [
          { tipo: 'falta', texto: `Antes, faça ${uma}` },
        ]);
        assert.deepEqual(sinaisDe(m(nome), { ...nada, feitas: chaves(...resto), cursando: chaves(uma) }), [
          { tipo: 'depende', texto: `Só se você passar em ${uma}` },
        ]);
      }
    }
});

test('choque: turno duplo, encosto de horário e o choque do mapa oficial', () => {
  // Semiologia I é quinta 10–12 e 13–17: o almoço fica livre.
  const semio = m('Semiologia e Propedêutica do Adulto I');
  assert.deepEqual(choques(semio, m('Envelhecimento e Saúde')), []);
  const almoco = { id: 'x', nome: 'x', horarios: [{ diaSemana: 4 as const, horarioInicio: '12:00', horarioFim: '13:00', horas: 1 }] };
  assert.deepEqual(choques(semio, almoco), []);
  assert.deepEqual(choques(semio, m('Farmacologia II')), [{ dia: 4, inicio: '13:00', fim: '17:00' }]);
  assert.deepEqual(choques(m('Sistema Digestório'), m('Sistema Hematopoético e Imunológico')), [
    { dia: 5, inicio: '09:00', fim: '10:00' },
  ]);
  const [s] = sinaisDe(m('Farmacologia I'), {
    ...nada,
    feitas: new Set(obrigatorias.map(chaveDe)),
    escolhidas: [m('Farmacologia II')],
  });
  assert.equal(s.texto, 'Bate com Farmacologia II, terça das 10h às 12h');
});

test('fora o choque do 2º período, nenhum período oficial bate consigo mesmo', () => {
  const pares: string[] = [];
  for (const a of obrigatorias)
    for (const b of obrigatorias)
      if (a.id < b.id && a.periodo === b.periodo && choques(a, b).length) pares.push(a.periodo);
  assert.deepEqual(pares, ['2']);
});

test('o que cabe não bate, não pede nada e não repete o que já foi feito', () => {
  const ate4 = obrigatorias.filter((c) => Number(c.periodo) <= 4);
  const s = { ...nada, feitas: new Set(ate4.map(chaveDe)), escolhidas: [m('Semiologia e Propedêutica do Adulto II')] };
  const lista = cabem(CAT, s);
  assert.ok(lista.length > 3);
  for (const c of lista) {
    assert.deepEqual(sinaisDe(c, s), []);
    assert.ok(!s.feitas.has(chaveDe(c)));
  }
  assert.ok(destrava(chaveDe({ nome: 'Semiologia e Propedêutica do Adulto II' })).size >= 15);
  assert.equal(destrava(chaveDe({ nome: 'Geriatria' })).size, 0);
});

test('o plano vira de semestre, guarda o que passou e percebe horário novo', () => {
  assert.equal(proximoSemestre('2026.2'), '2027.1');
  assert.equal(proximoSemestre('2027.1'), '2027.2');
  const farma = m('Farmacologia I');
  const p = {
    ...planoVigente(null, '2026.2'),
    feitas: ['fund-biologicos'],
    planos: { A: [chaveDe(farma)], B: [], C: [] },
    fotos: { [chaveDe(farma)]: fotoDe(farma) },
  };
  assert.equal(planoVigente(p, '2027.1'), p);
  assert.deepEqual(planoVigente({ ...p, usado: true }, '2027.1'), {
    ...planoVigente(null, '2027.1'),
    feitas: ['fund-biologicos'],
  });
  assert.deepEqual(mudaram(p, CAT), []);
  const novo = CAT.map((c) =>
    c === farma ? { ...c, blocosAula: undefined, horarios: [{ ...c.horarios[0], diaSemana: 5 as const }] } : c
  );
  assert.deepEqual(mudaram(p, novo).map((c) => c.nome), ['Farmacologia I']);
  assert.deepEqual(diasLivres([farma]), [1, 3, 4, 5]);
  assert.deepEqual(lerPlano(JSON.parse(JSON.stringify(p))), p);
  const backup = (planejamento: unknown) =>
    parseAndValidateBackupJson(JSON.stringify({ materias: [], planejamento }), {
      targetUserId: 'u',
      defaultSemestreId: '2026.2',
    }).planejamento;
  assert.deepEqual(backup(p), p);
  assert.equal(backup(undefined), undefined);
  assert.equal(lerPlano({ para: 'x' }), null);
  assert.deepEqual(lerPlano({ para: '2027.1', feitas: ['ok', '<b>', 3], planos: { A: 'x' } })?.feitas, ['ok']);
});
