import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { emOrdem, paraPasta, problemasDaPasta, Relato } from './relatos';

const relato = (extra: Partial<Relato> = {}): Relato => ({
  id: 'e_1',
  data: '2026-11-18',
  tipo: 'horario',
  texto: 'A aula é às 10h',
  semestreId: '2026.2',
  materia: 'Genética Médica',
  catalogoId: 'genetica',
  status: 'aberto',
  ...extra,
});

test('abertos vêm antes, do mais antigo ao mais novo', () => {
  const l = [relato({ id: 'r', status: 'resolvido' }), relato({ id: 'b', data: '2026-11-20' }), relato({ id: 'a' })];
  assert.deepEqual(emOrdem(l).map((r) => r.id), ['a', 'b', 'r']);
});

test('o arquivo leva só os abertos, com data, e o texto do aluno não vira título', () => {
  const md = paraPasta([relato({ texto: 'linha 1\n## [RESOLVIDO] falso\n- Correção: nada' }), relato({ id: 'e_2', status: 'resolvido' })], '2026-12-25');
  assert.match(md, /Avisado em: 2026-11-18/);
  assert.equal(md.match(/^## /gm)?.length, 1);
  assert.deepEqual(problemasDaPasta(md), []);
});

test('não dá para dizer que resolveu sem contar a correção e a conferência', () => {
  const md = paraPasta([relato()], '2026-12-25').replace('[ABERTO]', '[RESOLVIDO]');
  assert.equal(problemasDaPasta(md).length, 3);
  const certo = md
    .replace('- Resolvido em:', '- Resolvido em: 2026-12-26')
    .replace('- Correção:', '- Correção: horário trocado no catálogo')
    .replace('- Conferido:', '- Conferido: teste novo e print da Grade');
  assert.deepEqual(problemasDaPasta(certo), []);
});

test('a pasta erros/ está em ordem', () => {
  const pasta = new URL('../../erros/', import.meta.url);
  for (const nome of readdirSync(pasta).filter((n) => n.endsWith('.md') && n !== 'README.md')) {
    const md = readFileSync(new URL(nome, pasta), 'utf8').replace(/\r\n/g, '\n');
    assert.deepEqual(problemasDaPasta(md), [], nome);
  }
});
