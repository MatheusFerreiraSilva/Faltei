import assert from 'node:assert/strict';
import test from 'node:test';
import { createSingleFlight } from './singleFlight';

test('toque duplo executa a ação uma única vez', async () => {
  const run = createSingleFlight();
  let calls = 0;
  const action = async () => {
    calls += 1;
    await Promise.resolve();
    return calls;
  };
  const [a, b] = await Promise.all([run('falta', action), run('falta', action)]);
  assert.equal(calls, 1);
  assert.deepEqual([a, b], [1, 1]);
});

test('chaves diferentes não se bloqueiam e a chave libera ao terminar, inclusive com erro', async () => {
  const run = createSingleFlight();
  let calls = 0;
  const ok = async () => {
    calls += 1;
  };
  await Promise.all([run('a', ok), run('b', ok)]);
  await run('a', ok);
  assert.equal(calls, 3);

  await assert.rejects(run('c', async () => { throw new Error('falhou'); }), /falhou/);
  await run('c', ok);
  assert.equal(calls, 4);
});

test('gravação sem internet (promessa pendente) não trava a ação para sempre', async () => {
  const run = createSingleFlight(20);
  let calls = 0;
  const pendente = () => {
    calls += 1;
    return new Promise<void>(() => {});
  };
  void run('a', pendente);
  void run('a', pendente);
  assert.equal(calls, 1);
  await new Promise((r) => setTimeout(r, 60));
  void run('a', pendente);
  assert.equal(calls, 2);
});
