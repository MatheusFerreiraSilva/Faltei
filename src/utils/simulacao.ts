import type { Humor } from '../visual/bicho';
import { DiaSemana, Feriado, MateriaStats, SemestreConfig, UserEvento, UserFalta, UserMateria } from '../types/domain';
import { addDaysIso, calculateMateriaStats, getDiaSemanaFromIso } from './attendance';
import { aulasDoDia, tituloDoEvento } from './aulas';
import { situacao } from './situacao';

export interface EfeitoNaMateria {
  antes: MateriaStats;
  depois: MateriaStats;
  datas: Array<{ data: string; diaSemana: DiaSemana; horas: number }>;
}

/** Como ficaria cada matéria se a pessoa faltasse nas datas escolhidas. Dia já registrado não conta de novo. */
export function simularDias(p: {
  dias: string[];
  materias: UserMateria[];
  faltas: UserFalta[];
  semestre: SemestreConfig;
  hoje: string;
}): EfeitoNaMateria[] {
  const jaTem = new Set(p.faltas.map((f) => `${f.materiaId} ${f.data}`));
  const datas = new Map<UserMateria, EfeitoNaMateria['datas']>();
  for (const data of [...new Set(p.dias)].sort()) {
    for (const { materia, horas } of aulasDoDia(p.materias, p.semestre, data)) {
      if (jaTem.has(`${materia.id} ${data}`)) continue;
      const lista = datas.get(materia) ?? [];
      lista.push({ data, diaSemana: getDiaSemanaFromIso(data) as DiaSemana, horas });
      datas.set(materia, lista);
    }
  }
  return [...datas].map(([materia, lista]) => {
    const novas = lista.map<UserFalta>((d, i) => ({
      id: `simulada_${i}`,
      userId: materia.userId,
      materiaId: materia.id,
      tipo: 'programada',
      ...d,
    }));
    return {
      datas: lista,
      antes: calculateMateriaStats(materia, p.faltas, p.semestre, p.hoje),
      depois: calculateMateriaStats(materia, [...p.faltas, ...novas], p.semestre, p.hoje),
    };
  });
}

export interface Veredito {
  titulo: 'Quando?' | 'Nem precisa' | 'Melhor não' | 'Cuidado' | 'Pode';
  motivo: string;
  humor: Humor;
}

/** Resposta curta do simulador. Prova no dia pesa mais que o saldo folgado. */
export function veredito(dias: string[], efeitos: EfeitoNaMateria[], provas: UserEvento[]): Veredito {
  if (dias.length === 0)
    return { titulo: 'Quando?', motivo: 'Toque nos dias em que você pensa em faltar.', humor: 'folga' };
  const provaTexto = provas[0] && `Tem ${tituloDoEvento(provas[0]).replace(/^./, (c) => c.toLowerCase())}.`;
  if (efeitos.length === 0)
    return provaTexto
      ? { titulo: 'Cuidado', motivo: provaTexto, humor: 'atencao' }
      : { titulo: 'Nem precisa', motivo: 'Não tem aula sua nesses dias.', humor: 'sem_aula' };
  const nota = { passou: 3, limite: 2, critico: 1, atencao: 0, folga: 0 };
  const [pior] = efeitos
    .map((e) => ({ nome: e.antes.materia.nome, s: situacao(e.depois) }))
    .sort((a, b) => nota[b.s.estado] - nota[a.s.estado] || a.s.fracao - b.s.fracao);
  if (pior.s.estado === 'passou')
    return { titulo: 'Melhor não', motivo: `${pior.nome} passa do limite.`, humor: 'critico' };
  if (provaTexto) return { titulo: 'Cuidado', motivo: provaTexto, humor: 'atencao' };
  if (nota[pior.s.estado] > 0)
    return { titulo: 'Cuidado', motivo: `${pior.nome} fica com ${pior.s.texto}.`, humor: 'atencao' };
  return { titulo: 'Pode', motivo: `${pior.nome} ainda fica com ${pior.s.texto}.`, humor: 'sem_aula' };
}

/** Dia que emenda um feriado de terça ou quinta com o fim de semana, dentro de `dias`. */
export function emenda(dias: string[], feriados: Feriado[]): string | null {
  for (const { data } of feriados) {
    if (!dias.includes(data)) continue;
    const dow = getDiaSemanaFromIso(data);
    const ponte = dow === 4 ? addDaysIso(data, 1) : dow === 2 || dow === 5 ? addDaysIso(data, -1) : dow === 1 ? addDaysIso(data, 1) : null;
    if (ponte && dias.includes(ponte)) return ponte;
  }
  return null;
}
