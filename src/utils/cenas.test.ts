import assert from 'node:assert/strict';
import test from 'node:test';
import { podeTocar } from './cenas';

test('uma cena por abertura, e só a mais importante passa na frente', () => {
  assert.equal(podeTocar('grade', 'todas', true, 0), true);
  assert.equal(podeTocar('fim', 'todas', true, 3), false);
  assert.equal(podeTocar('critica', 'todas', true, 3), false);
  assert.equal(podeTocar('limite', 'todas', true, 3), true);
});
test('a escolha em Ajustes vale: só avisos ou nenhuma', () => {
  assert.equal(podeTocar('grade', 'avisos', true, 0), false);
  assert.equal(podeTocar('limite', 'avisos', true, 0), true);
  assert.equal(podeTocar('limite', 'nenhuma', true, 0), false);
});
test('sem animação, só os avisos aparecem, parados', () => {
  assert.equal(podeTocar('critica', 'todas', false, 0), true);
  assert.equal(podeTocar('novo', 'todas', false, 0), false);
});
