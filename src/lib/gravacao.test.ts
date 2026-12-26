import test from 'node:test';
import assert from 'node:assert/strict';
import { assinarGravacao, gravar, lerGravacao, limparErroGravacao } from './gravacao';

const pausa = (ms: number) => new Promise((r) => setTimeout(r, ms));

test('gravar libera a tela sem internet e conta o que falta enviar', async () => {
  let confirmar = () => {};
  const servidor = new Promise<void>((r) => (confirmar = r));
  let avisos = 0;
  const parar = assinarGravacao(() => (avisos += 1));
  await gravar(servidor, { esperaMs: 5 });
  assert.equal(lerGravacao().pendentes, 1);
  confirmar();
  await pausa(0);
  assert.deepEqual(lerGravacao(), { pendentes: 0, erro: null });
  assert.equal(avisos, 2);
  parar();
});

test('gravar rejeita a recusa imediata e avisa a tardia', async () => {
  await assert.rejects(gravar(Promise.reject(new Error('negado')), { esperaMs: 50 }), /negado/);
  assert.match(lerGravacao().erro || '', /desfeita/);
  limparErroGravacao();

  let recusar = (_: Error) => {};
  const servidor = new Promise<void>((_, rej) => (recusar = rej));
  await gravar(servidor, { esperaMs: 5 });
  assert.equal(lerGravacao().erro, null);
  recusar(new Error('negado'));
  await pausa(0);
  assert.equal(lerGravacao().pendentes, 0);
  assert.match(lerGravacao().erro || '', /desfeita/);
  limparErroGravacao();
});

test('recusa por permissão com reserva não vira erro; outra falha continua virando', async () => {
  let guardou = 0;
  const negada = Object.assign(new Error('x'), { code: 'permission-denied' });
  await gravar(Promise.reject(negada), { esperaMs: 50, guardar: () => (guardou += 1) });
  assert.equal(guardou, 1);
  assert.equal(lerGravacao().erro, null);
  await assert.rejects(gravar(Promise.reject(new Error('caiu')), { esperaMs: 50, guardar: () => (guardou += 1) }));
  assert.equal(guardou, 1);
});
