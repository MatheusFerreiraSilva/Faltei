import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SEMESTRE_2026_2 as S } from '../data/seed2026_2';
import { UserEvento, UserFalta, UserMateria } from '../types/domain';
import { bloqueioDaConta, ehUnirio } from './acesso';
import { gerarAgenda } from './exportarAgenda';

test('só conta da UNIRIO confirmada entra; o administrador é a exceção', () => {
  assert.ok(ehUnirio('Aluna@EDU.unirio.br '));
  for (const e of ['a@unirio.br', 'a@edu.unirio.br.com', 'a@xedu.unirio.br', 'a@edu-unirio.br', '@edu.unirio.br', '', null])
    assert.ok(!ehUnirio(e), String(e));
  const c = { email: 'a@edu.unirio.br', confirmado: true, admin: false, aceitou: true };
  assert.equal(bloqueioDaConta(c), null);
  assert.equal(bloqueioDaConta({ ...c, confirmado: false }), 'confirmar');
  assert.equal(bloqueioDaConta({ ...c, aceitou: false }), 'termos');
  assert.equal(bloqueioDaConta({ ...c, email: 'a@gmail.com' }), 'dominio');
  assert.equal(bloqueioDaConta({ ...c, email: 'a@gmail.com', admin: true }), null);
});

const m: UserMateria = {
  id: 'm1',
  userId: 'u',
  semestreId: S.id,
  nome: 'Farmacologia, teoria; e prática com um nome comprido para obrigar a dobra da linha',
  periodo: '4',
  local: 'Sala 1',
  horarios: [{ diaSemana: 5, horarioInicio: '08:00', horarioFim: '10:00', horas: 2 }],
  regraModo: 'horas_totais',
  cargaHorariaTotal: 32,
  percentualLimite: 25,
  cotaIsoladaPorDia: false,
};
const prova: UserEvento = {
  id: 'e1',
  userId: 'u',
  disciplinaNome: 'Farmacologia',
  semestreId: S.id,
  data: '2026-11-25',
  tipo: 'prova',
  titulo: 'Prova 1',
};
const cancelada: UserFalta = {
  id: 'f',
  userId: 'u',
  materiaId: 'm1',
  data: '2026-09-11',
  diaSemana: 5,
  horas: 2,
  tipo: 'sem_aula',
};
const base = {
  semestre: S,
  materias: [m],
  faltas: [cancelada],
  eventos: [prova, { ...prova, id: 'e2', horario: '10:30' }, { ...prova, id: 'e3', tipo: 'sem_aula' as const }],
  provas: true,
  aulas: true,
  avisar: true,
  agora: new Date('2026-11-18T13:00:00Z'),
};

test('agenda: provas, aulas toda semana, feriado e aula cancelada de fora, com aviso', () => {
  const { texto, total } = gerarAgenda(base);
  const linhas = texto.replace(/\r\n /g, '').split('\r\n');
  assert.equal(total, 3);
  assert.ok(texto.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75));
  assert.ok(linhas.includes('DTSTART;VALUE=DATE:20261125') && linhas.includes('DTEND;VALUE=DATE:20261126'));
  assert.ok(linhas.includes('DTSTART;TZID=America/Sao_Paulo:20261125T103000'));
  assert.ok(linhas.some((l) => l.startsWith('SUMMARY:Farmacologia\\, teoria\\; e prática')));
  assert.ok(linhas.includes('EXDATE;TZID=America/Sao_Paulo:20260911T080000'));
  assert.ok(linhas.includes('EXDATE;TZID=America/Sao_Paulo:20261120T080000')); // feriado
  assert.ok(linhas.some((l) => l.startsWith('RRULE:FREQ=WEEKLY;UNTIL=')));
  assert.equal(linhas.filter((l) => l === 'BEGIN:VALARM').length, 3);
  assert.equal(linhas.filter((l) => l === 'BEGIN:VEVENT').length, linhas.filter((l) => l === 'END:VEVENT').length);
});

test('agenda respeita o que a pessoa desligou', () => {
  const r = gerarAgenda({ ...base, aulas: false, avisar: false });
  assert.equal(r.total, 2);
  assert.ok(!r.texto.includes('VALARM') && !r.texto.includes('RRULE'));
});
