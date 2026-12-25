import { SemestreConfig } from '../types/domain';

export type MomentoSemestre = 'antes' | 'aulas' | 'encerrado';

export interface DiaSemAula {
  motivo: 'antes' | 'encerrado' | 'feriado' | 'domingo';
  /** Palavra curta para a faixa da semana. */
  rotulo: string;
  titulo: string;
  texto: string;
}

function dataCurta(iso: string): string {
  const [, mes, dia] = iso.split('-');
  return `${dia}/${mes}`;
}

export function momentoDoSemestre(semestre: SemestreConfig, iso: string): MomentoSemestre {
  if (iso < semestre.dataInicio) return 'antes';
  if (iso > semestre.dataFim) return 'encerrado';
  return 'aulas';
}

/** Diz por que não há aula nessa data, ou `null` quando é dia letivo. */
export function diaSemAula(iso: string, semestre: SemestreConfig): DiaSemAula | null {
  const momento = momentoDoSemestre(semestre, iso);
  if (momento === 'encerrado') {
    return {
      motivo: 'encerrado',
      rotulo: 'Férias',
      titulo: 'Sem aulas: o semestre acabou',
      texto: `As aulas de ${semestre.id} terminaram em ${dataCurta(semestre.dataFim)}.`,
    };
  }
  if (momento === 'antes') {
    return {
      motivo: 'antes',
      rotulo: 'Férias',
      titulo: 'As aulas ainda não começaram',
      texto: `As aulas de ${semestre.id} começam em ${dataCurta(semestre.dataInicio)}.`,
    };
  }
  const feriado = semestre.feriados.find((f) => f.data === iso);
  if (feriado) {
    return {
      motivo: 'feriado',
      rotulo: 'Feriado',
      titulo: `Feriado: ${feriado.nome}`,
      texto: 'Não tem aula hoje, e seu saldo não muda.',
    };
  }
  if (new Date(`${iso}T12:00:00Z`).getUTCDay() === 0) {
    return {
      motivo: 'domingo',
      rotulo: 'Livre',
      titulo: 'Domingo é dia livre',
      texto: 'Nenhuma aula acontece aos domingos.',
    };
  }
  return null;
}

/** Separa o que é do semestre vigente do que ficou de semestres anteriores. */
export function separarPorSemestre<T extends { semestreId: string }>(itens: T[], semestreId: string) {
  const atuais: T[] = [];
  const anteriores: T[] = [];
  for (const item of itens) (item.semestreId === semestreId ? atuais : anteriores).push(item);
  return { atuais, anteriores };
}
