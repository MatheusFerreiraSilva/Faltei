import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SEMESTRE_2026_2 } from '../data/seed2026_2';
import { UserFalta, UserMateria } from '../types/domain';
import { calculateMateriaStats, simulateAbsenceRange } from './attendance';
import { aulasDoDia, resumoDaSemana } from './aulas';
import { dataRelativa, hora } from './datas';
import { emenda, simularDias, veredito } from './simulacao';
import { montarSemana } from './semanaGrade';
import { situacao } from './situacao';

const HOJE = '2026-11-18'; // quarta
const S = SEMESTRE_2026_2;
const mat = (id: string, dia: number, horas: number, extra: Partial<UserMateria> = {}): UserMateria => ({
  id,
  userId: 'u',
  semestreId: S.id,
  nome: id,
  periodo: '4',
  horarios: [{ diaSemana: dia as 3, horarioInicio: '08:00', horarioFim: `${8 + horas}:00`, horas }],
  regraModo: 'horas_totais',
  cargaHorariaTotal: 64,
  percentualLimite: 25,
  cotaIsoladaPorDia: false,
  ...extra,
});
const falta = (materiaId: string, data: string, horas: number, extra: Partial<UserFalta> = {}): UserFalta => ({
  id: `${materiaId}${data}${extra.blocoId ?? ''}`,
  userId: 'u',
  materiaId,
  data,
  diaSemana: 3,
  horas,
  tipo: 'falta',
  ...extra,
});
const sit = (m: UserMateria, f: UserFalta[]) => situacao(calculateMateriaStats(m, f, S, HOJE));

test('situação acompanha o saldo, da folga ao estouro', () => {
  const m = mat('a', 3, 4);
  const dias = ['2026-09-02', '2026-09-09', '2026-09-16', '2026-09-23', '2026-09-30'];
  const passo = (n: number) => sit(m, dias.slice(0, n).map((d) => falta('a', d, 4)));
  assert.deepEqual([passo(0).texto, passo(0).estado, passo(0).fracao], ['16h', 'folga', 1]);
  assert.equal(passo(3).estado, 'critico');
  assert.match(passo(3).frase, /mais 1\u00a0aula/);
  assert.equal(passo(4).estado, 'limite');
  assert.equal(passo(4).texto, '0h');
  assert.equal(passo(5).estado, 'passou');
  assert.equal(passo(5).texto, '−4h');
});

test('por número de faltas usa a palavra no singular e no plural', () => {
  const m = mat('a', 3, 2, { regraModo: 'limite_fixo', limiteFaltas: 2 });
  assert.equal(sit(m, []).texto, '2 faltas');
  assert.equal(sit(m, [falta('a', '2026-09-02', 2)]).texto, '1 falta');
});

test('horários: feriado e fora do semestre não têm aula', () => {
  const m = [mat('sexta', 5, 4), mat('quarta', 3, 4)];
  assert.equal(aulasDoDia(m, S, '2026-11-20').length, 0);
  assert.equal(aulasDoDia(m, S, '2026-12-25').length, 0);
  assert.deepEqual(aulasDoDia(m, S, HOJE).map((a) => a.materia.id), ['quarta']);
  assert.equal(hora('08:00'), '8h');
  assert.equal(hora('15:30'), '15h30');
  assert.equal(dataRelativa('2026-11-17', HOJE), 'Ontem');
});

test('resumo da semana conta dois turnos como uma falta e ignora aula cancelada', () => {
  const m = [mat('a', 3, 8), mat('b', 2, 2)];
  const faltas = [
    falta('a', HOJE, 4, { blocoId: 'm' }),
    falta('a', HOJE, 4, { blocoId: 't' }),
    falta('b', '2026-11-17', 2, { tipo: 'sem_aula' }),
    falta('b', '2026-11-10', 2),
  ];
  const r = resumoDaSemana({
    hoje: HOJE,
    semestre: S,
    materias: m,
    faltas,
    eventos: [],
    stats: m.map((x) => calculateMateriaStats(x, faltas, S, HOJE)),
  });
  assert.equal(r.faltas, 1);
  assert.equal(r.horas, 8);
  assert.deepEqual(r.dias.map((d) => d.marca), ['livre', 'nada', 'falta', 'livre', 'livre']);
  assert.equal(r.proxima.aulas, 2);
});

test('simular dias soltos dá o mesmo que o cálculo por intervalo', () => {
  const m = [mat('a', 3, 4), mat('b', 4, 2), mat('c', 5, 4)];
  const faltas = [falta('b', '2026-11-19', 2)];
  const p = { materias: m, faltas, semestre: S, hoje: HOJE };
  const soltos = simularDias({ ...p, dias: ['2026-11-25', '2026-11-19', '2026-11-20', '2026-11-27'] });
  // A quinta já tem registro e a sexta 20 é feriado: sobram a quarta 25 e a sexta 27.
  assert.deepEqual(soltos.map((e) => [e.antes.materia.id, e.datas.length]), [['a', 1], ['c', 1]]);
  const semana = simularDias({ ...p, dias: ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27'] });
  const antigo = simulateAbsenceRange(m, faltas, S, '2026-11-23', '2026-11-27', HOJE);
  for (const item of antigo.itens) {
    const novo = semana.find((e) => e.antes.materia.id === item.materia.id)!;
    assert.equal(novo.depois.restanteLivre, item.depois.restanteLivre);
  }
});

test('veredito do simulador: limite, prova, folga e dia sem aula', () => {
  const m = mat('a', 3, 4);
  const evento = { id: 'e', userId: 'u', disciplinaNome: 'Farmacologia', semestreId: S.id, data: '2026-11-25', tipo: 'prova', titulo: 'P2' } as const;
  const responder = (n: number, provas: (typeof evento)[] = []) => {
    const faltas = ['2026-09-02', '2026-09-09', '2026-09-16', '2026-09-23'].slice(0, n).map((d) => falta('a', d, 4));
    const dias = ['2026-11-25'];
    return veredito(dias, simularDias({ dias, materias: [m], faltas, semestre: S, hoje: HOJE }), provas);
  };
  assert.equal(veredito([], [], []).titulo, 'Quando?');
  assert.equal(responder(0).titulo, 'Pode');
  assert.deepEqual(responder(0, [evento]), {
    titulo: 'Cuidado',
    motivo: 'Tem prova de Farmacologia.',
    humor: 'atencao',
  });
  assert.equal(responder(3).titulo, 'Cuidado');
  assert.equal(responder(4).titulo, 'Melhor não');
  assert.equal(veredito(['2026-11-20'], [], []).titulo, 'Nem precisa');
  // Sexta, 20 de novembro, é feriado: a emenda é a quinta.
  assert.equal(emenda(['2026-11-19', '2026-11-20'], S.feriados), '2026-11-19');
});

test('grade da semana divide a largura só entre aulas que se cruzam', () => {
  const cedo = mat('a', 1, 4);
  const junto = mat('b', 1, 2);
  const tarde = mat('c', 1, 2, {
    horarios: [{ diaSemana: 1, horarioInicio: '13:00', horarioFim: '15:00', horas: 2 }],
  });
  const g = montarSemana([cedo, junto, tarde]);
  assert.deepEqual(g.dias, [1, 2, 3, 4, 5]);
  assert.deepEqual(g.blocos.map((b) => [b.materia.id, b.coluna, b.colunas]), [['a', 0, 2], ['b', 1, 2], ['c', 0, 1]]);
  assert.equal(g.blocos[2].topo, 5);
});
