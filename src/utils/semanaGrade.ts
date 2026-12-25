import { UserMateria } from '../types/domain';
import { getMateriaBlocos } from './attendance';

export interface BlocoSemana {
  id: string;
  materia: UserMateria;
  dia: number;
  inicio: string;
  fim: string;
  local: string;
  /** Posição em horas a partir de `primeira`. */
  topo: number;
  altura: number;
  /** Aulas no mesmo horário dividem a largura. */
  coluna: number;
  colunas: number;
}
export interface SemanaGrade {
  dias: number[];
  primeira: number;
  ultima: number;
  blocos: BlocoSemana[];
}

export const emHoras = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h + (m || 0) / 60;
};

export function montarSemana(materias: UserMateria[]): SemanaGrade {
  const crus = materias.flatMap((materia) =>
    getMateriaBlocos(materia).map((b, i) => {
      const de = emHoras(b.horarioInicio);
      const ate = emHoras(b.horarioFim);
      return {
        id: `${materia.id}-${b.diaSemana}-${i}`,
        materia,
        dia: b.diaSemana as number,
        inicio: b.horarioInicio,
        fim: b.horarioFim,
        local: b.local || materia.local || '',
        de,
        ate: ate > de ? ate : de + Math.max(0.5, b.horas),
      };
    })
  );
  const primeira = Math.min(8, ...crus.map((b) => Math.floor(b.de)));
  const ultima = Math.max(17, ...crus.map((b) => Math.ceil(b.ate)));
  const dias = crus.some((b) => b.dia === 6) ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5];
  const blocos: BlocoSemana[] = [];
  for (const dia of dias) {
    let grupo: typeof crus = [];
    let fim = 0;
    const fechar = () => {
      const colunas: number[] = [];
      const lugar = grupo.map((b) => {
        let c = colunas.findIndex((ate) => ate <= b.de);
        if (c < 0) c = colunas.length;
        colunas[c] = b.ate;
        return c;
      });
      grupo.forEach(({ de, ate, ...b }, i) =>
        blocos.push({ ...b, topo: de - primeira, altura: ate - de, coluna: lugar[i], colunas: colunas.length })
      );
      grupo = [];
    };
    for (const b of crus.filter((x) => x.dia === dia).sort((a, c) => a.de - c.de || c.ate - a.ate)) {
      if (grupo.length && b.de >= fim) {
        fechar();
        fim = 0;
      }
      grupo.push(b);
      fim = Math.max(fim, b.ate);
    }
    fechar();
  }
  return { dias, primeira, ultima, blocos };
}
