import assert from 'node:assert/strict';
import test from 'node:test';
import { CATALOGO_2026_2, SEMESTRE_2026_2 } from '../data/seed2026_2';
import { buildMateriaFromCatalogo } from '../stores/materiaFactory';
import { UserMateria } from '../types/domain';
import { calculateMateriaStats } from './attendance';
import { comRegras, recusado, soRegra, usaNovidade, versaoAntiga } from './reserva';

const m = buildMateriaFromCatalogo(CATALOGO_2026_2[0], 'ana', SEMESTRE_2026_2) as UserMateria;
const fixa: UserMateria = { ...m, regraModo: 'limite_fixo', limiteFaltas: 3, horasSemanais: 2 };

test('a versão para regras antigas não leva nada novo, e a reserva devolve a regra escolhida', () => {
  const antiga = versaoAntiga(fixa);
  assert.equal(usaNovidade(antiga), false);
  assert.equal(antiga.regraModo, 'horas_totais');
  assert.deepEqual(comRegras([antiga], { [m.id]: soRegra(fixa) }), [fixa]);
});

test('o saldo com a regra na reserva é o mesmo de quando o servidor aceita', () => {
  const [guardada] = comRegras([versaoAntiga(fixa)], { [m.id]: soRegra(fixa) });
  const saldo = (x: UserMateria) => calculateMateriaStats(x, [], SEMESTRE_2026_2, '2026-11-18').restanteLivre;
  assert.equal(saldo(guardada), saldo(fixa));
});

test('a reserva só guarda a regra: nome, sala e horário seguem os do servidor', () => {
  assert.deepEqual(Object.keys(soRegra({ nome: 'X', local: 'Y', horarios: [], percentualLimite: 30 })), ['percentualLimite']);
  assert.equal(recusado({ code: 'permission-denied' }), true);
  assert.equal(recusado({ code: 'unavailable' }), false);
});
