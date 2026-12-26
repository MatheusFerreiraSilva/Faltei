import { CatalogoDisciplina, UserFalta, UserMateria } from '../types/domain';
import { getDiaSemanaFromIso } from './attendance';

type Grade = Pick<UserMateria, 'horarios' | 'local'>;

/** Horários e salas em um texto só, em ordem: dois iguais são a mesma aula, venham como vierem. */
export const assinatura = (g: Grade): string =>
  [
    ...g.horarios
      .map((h) => [h.diaSemana, h.horarioInicio, h.horarioFim, h.horas, (h.local ?? '').trim()].join(' '))
      .sort(),
    (g.local ?? '').trim(),
  ].join('|');

export interface HorarioMudou {
  materia: UserMateria;
  nova: CatalogoDisciplina;
  soSala: boolean;
  /** Muda a cada correção: recusar uma não esconde a próxima. */
  chave: string;
}

/** Matérias da grade cujo horário ou sala não é mais o do catálogo. */
export function horariosQueMudaram(
  materias: UserMateria[],
  catalogo: CatalogoDisciplina[],
  semestreId: string
): HorarioMudou[] {
  const porId = new Map(catalogo.filter((c) => c.semestreId === semestreId).map((c) => [c.id, c]));
  return materias.flatMap((materia) => {
    const nova = materia.semestreId === semestreId && materia.catalogoId ? porId.get(materia.catalogoId) : undefined;
    if (!nova || assinatura(nova) === assinatura(materia)) return [];
    const semSala = (g: Grade) =>
      assinatura({ local: '', horarios: g.horarios.map((h) => ({ ...h, local: undefined })) });
    return [{ materia, nova, soSala: semSala(nova) === semSala(materia), chave: `${materia.id}:${assinatura(nova)}` }];
  });
}

/** Faltas marcadas para dias em que a matéria deixa de ter aula. */
export function marcadasForaDoHorario(m: HorarioMudou, faltas: UserFalta[], hoje: string): UserFalta[] {
  const dias = new Set<number>(m.nova.horarios.map((h) => h.diaSemana));
  return faltas.filter(
    (f) =>
      f.materiaId === m.materia.id && f.tipo === 'programada' && f.data >= hoje && !dias.has(getDiaSemanaFromIso(f.data))
  );
}
