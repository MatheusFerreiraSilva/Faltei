import assert from 'node:assert/strict';
import test from 'node:test';
import { CATALOGO_2026_2, SEMESTRE_2026_2 } from '../data/seed2026_2';
import { buildMateriaFromCatalogo } from '../stores/materiaFactory';
import { UserFalta, UserMateria } from '../types/domain';
import { calculateMateriaStats } from './attendance';
import { horariosQueMudaram, marcadasForaDoHorario } from './horarioMudou';

const cat = CATALOGO_2026_2.find((c) => c.nome === 'Farmacologia I')!;
const m = buildMateriaFromCatalogo(cat, 'ana', SEMESTRE_2026_2) as UserMateria;
const falta = (data: string, diaSemana: UserFalta['diaSemana'], tipo: UserFalta['tipo']): UserFalta => ({
  id: data, userId: 'ana', materiaId: m.id, data, diaSemana, horas: 4, tipo,
});

test('grade igual ao catálogo não avisa nada', () => {
  const todas = CATALOGO_2026_2.map((c) => buildMateriaFromCatalogo(c, 'ana', SEMESTRE_2026_2) as UserMateria);
  assert.deepEqual(horariosQueMudaram(todas, CATALOGO_2026_2, '2026.2'), []);
});

test('avisa quando muda o dia, separa troca só de sala e ignora matéria própria', () => {
  const quarta = { ...cat, horarios: cat.horarios.map((h) => ({ ...h, diaSemana: 3 as const })) };
  const [a] = horariosQueMudaram([m], [quarta], '2026.2');
  assert.equal(a.soSala, false);
  const [b] = horariosQueMudaram([m], [{ ...cat, local: 'Sala 9' }], '2026.2');
  assert.equal(b.soSala, true);
  assert.notEqual(a.chave, b.chave);
  assert.deepEqual(horariosQueMudaram([{ ...m, catalogoId: undefined }], [quarta], '2026.2'), []);
  assert.deepEqual(horariosQueMudaram([m], [{ ...quarta, semestreId: '2027.1' }], '2026.2'), []);
});

test('aceitar o horário novo não mexe nas faltas nem no limite, e aponta a falta marcada em dia que saiu', () => {
  const quarta = { ...cat, horarios: cat.horarios.map((h) => ({ ...h, diaSemana: 3 as const })) };
  const faltas = [falta('2026-09-08', 2, 'falta'), falta('2026-11-24', 2, 'programada')];
  const antes = calculateMateriaStats(m, faltas, SEMESTRE_2026_2, '2026-11-18');
  const depois = calculateMateriaStats({ ...m, horarios: quarta.horarios }, faltas, SEMESTRE_2026_2, '2026-11-18');
  assert.equal(depois.restanteLivre, antes.restanteLivre);
  const [mudou] = horariosQueMudaram([m], [quarta], '2026.2');
  assert.deepEqual(marcadasForaDoHorario(mudou, faltas, '2026-11-18').map((f) => f.data), ['2026-11-24']);
});
