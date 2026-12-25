import { FLUXOGRAMA } from '../data/fluxograma';
import { CatalogoDisciplina, Planejamento, UserMateria, VersaoPlano } from '../types/domain';
import { getMateriaBlocos } from './attendance';
import { DIAS, hora } from './datas';
import { slugifyDisciplinaNome } from './disciplinaKey';
import { emHoras } from './semanaGrade';

/** Nome sem acento: vale de um semestre para o outro, ao contrário do id do catálogo. */
export const chaveDe = (m: { nome: string }) => slugifyDisciplinaNome(m.nome);

const porNumero = new Map(FLUXOGRAMA.map(([n, nomes]) => [n, nomes]));
const pede = new Map<string, string[]>();
for (const [, nomes, numeros] of FLUXOGRAMA)
  for (const nome of nomes) pede.set(chaveDe({ nome }), numeros.flatMap((n) => porNumero.get(n) ?? []));

/** Nomes das matérias exigidas antes desta. */
export const preRequisitos = (chave: string): string[] => pede.get(chave) ?? [];

const libera = new Map<string, Set<string>>();
/** Tudo o que esta matéria destrava, inclusive de forma indireta. */
export function destrava(chave: string): Set<string> {
  const pronto = libera.get(chave);
  if (pronto) return pronto;
  const achadas = new Set<string>();
  libera.set(chave, achadas);
  for (const [outra, nomes] of pede)
    if (nomes.some((nome) => chaveDe({ nome }) === chave)) {
      achadas.add(outra);
      destrava(outra).forEach((x) => achadas.add(x));
    }
  return achadas;
}

type ComHorario = Pick<UserMateria, 'id' | 'nome' | 'horarios' | 'blocosAula'> & { local?: string };
export interface Choque {
  dia: number;
  inicio: string;
  fim: string;
}
/** Trechos da semana em que duas matérias se cruzam. Terminar às 10h e começar às 10h não é choque. */
export function choques(a: ComHorario, b: ComHorario): Choque[] {
  const lista: Choque[] = [];
  for (const x of getMateriaBlocos(a))
    for (const y of getMateriaBlocos(b)) {
      if (x.diaSemana !== y.diaSemana) continue;
      const inicio = emHoras(x.horarioInicio) > emHoras(y.horarioInicio) ? x.horarioInicio : y.horarioInicio;
      const fim = emHoras(x.horarioFim) < emHoras(y.horarioFim) ? x.horarioFim : y.horarioFim;
      if (emHoras(inicio) < emHoras(fim)) lista.push({ dia: x.diaSemana, inicio, fim });
    }
  return lista;
}

export interface Sinal {
  tipo: 'bate' | 'falta' | 'depende';
  texto: string;
  /** Matéria com que bate. */
  com?: string;
}
export interface Situacoes {
  feitas: ReadonlySet<string>;
  cursando: ReadonlySet<string>;
  escolhidas: ComHorario[];
  /** O semestre em curso já terminou: falta só a pessoa dizer no que passou. */
  acabou?: boolean;
}
const juntar = (nomes: string[]) =>
  nomes.length > 3
    ? `${nomes.slice(0, 2).join(', ')} e mais ${nomes.length - 2}`
    : nomes.length > 1
      ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}`
      : nomes[0];

export function batidas(m: ComHorario, escolhidas: ComHorario[]): Sinal[] {
  const sinais: Sinal[] = [];
  for (const outra of escolhidas) {
    if (outra.id === m.id) continue;
    const c = choques(m, outra);
    if (c.length > 0)
      sinais.push({
        tipo: 'bate',
        com: outra.id,
        texto: `Bate com ${outra.nome}, ${c.map((x) => `${DIAS[x.dia]} das ${hora(x.inicio)} às ${hora(x.fim)}`).join(' e ')}`,
      });
  }
  return sinais;
}

export function sinaisDe(m: ComHorario, { feitas, cursando, escolhidas, acabou }: Situacoes): Sinal[] {
  const sinais = batidas(m, escolhidas);
  const abertos = preRequisitos(chaveDe(m)).filter((nome) => !feitas.has(chaveDe({ nome })));
  const faltam = abertos.filter((nome) => !cursando.has(chaveDe({ nome })));
  const dependem = abertos.filter((nome) => cursando.has(chaveDe({ nome })));
  if (faltam.length > 0) sinais.push({ tipo: 'falta', texto: `Antes, faça ${juntar(faltam)}` });
  if (dependem.length > 0)
    sinais.push({
      tipo: 'depende',
      texto: acabou ? `Você passou em ${juntar(dependem)}?` : `Só se você passar em ${juntar(dependem)}`,
    });
  return sinais;
}

/** Matérias que a pessoa pode fazer e que cabem no que já escolheu; antes, as que mais destravam o curso. */
export function cabem(catalogo: CatalogoDisciplina[], s: Situacoes): CatalogoDisciplina[] {
  const dentro = new Set(s.escolhidas.map(chaveDe));
  return catalogo
    .filter((c) => {
      const k = chaveDe(c);
      return !dentro.has(k) && !s.feitas.has(k) && !s.cursando.has(k) && sinaisDe(c, s).every((x) => x.tipo === 'depende');
    })
    .sort(
      (a, b) =>
        Number(a.periodo === 'optativa') - Number(b.periodo === 'optativa') ||
        destrava(chaveDe(b)).size - destrava(chaveDe(a)).size ||
        a.periodo.localeCompare(b.periodo) ||
        a.nome.localeCompare(b.nome)
    );
}

export const horasPorSemana = (ms: ComHorario[]) =>
  ms.flatMap((m) => getMateriaBlocos(m)).reduce((n, b) => n + b.horas, 0);
export const diasLivres = (ms: ComHorario[]) => {
  const com = new Set(ms.flatMap((m) => getMateriaBlocos(m).map((b) => b.diaSemana as number)));
  return [1, 2, 3, 4, 5].filter((d) => !com.has(d));
};

export const VERSOES: VersaoPlano[] = ['A', 'B', 'C'];
export function proximoSemestre(id: string): string {
  const [ano, metade] = id.split('.').map(Number);
  if (!ano || !metade) return id;
  return metade >= 2 ? `${ano + 1}.1` : `${ano}.2`;
}
/** Nova pasta de planos quando o semestre planejado já foi usado ou ficou para trás. O que passou continua. */
export function planoVigente(p: Planejamento | null, semestreAtual: string): Planejamento {
  const vale = p && p.para >= semestreAtual && !(p.usado && p.para === semestreAtual);
  if (vale) return p;
  return {
    para: proximoSemestre(semestreAtual),
    feitas: p?.feitas ?? [],
    planos: { A: [], B: [], C: [] },
    aberto: 'A',
    fotos: {},
  };
}

/** Assinatura dos horários, para saber o que mudou quando sai o mapa oficial. */
export const fotoDe = (m: ComHorario) =>
  getMateriaBlocos(m)
    .map((b) => `${b.diaSemana}${b.horarioInicio}${b.horarioFim}`)
    .join('|');
export function mudaram(p: Planejamento, catalogo: CatalogoDisciplina[]): CatalogoDisciplina[] {
  const no = new Set(VERSOES.flatMap((v) => p.planos[v]));
  return catalogo.filter((c) => {
    const antes = p.fotos[chaveDe(c)];
    return no.has(chaveDe(c)) && antes !== undefined && antes !== fotoDe(c);
  });
}

/** Item do catálogo no formato que o desenho da semana entende. */
export const comoMateria = (c: CatalogoDisciplina): UserMateria => ({
  ...c,
  userId: '',
  regraModo: 'horas_totais',
  percentualLimite: 25,
  cotaIsoladaPorDia: false,
});

const TEXTO = /^[a-z0-9-]{1,96}$/;
const listaSegura = (v: unknown, max: number) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && TEXTO.test(x)))].slice(0, max) : [];
/** Lê um plano vindo de fora (nuvem, aparelho ou cópia) sem confiar no formato. */
export function lerPlano(v: unknown): Planejamento | null {
  if (typeof v !== 'object' || v === null) return null;
  const p = v as Partial<Planejamento>;
  if (typeof p.para !== 'string' || !/^\d{4}\.\d$/.test(p.para)) return null;
  return {
    para: p.para,
    feitas: listaSegura(p.feitas, 120),
    planos: { A: listaSegura(p.planos?.A, 40), B: listaSegura(p.planos?.B, 40), C: listaSegura(p.planos?.C, 40) },
    aberto: VERSOES.includes(p.aberto as VersaoPlano) ? (p.aberto as VersaoPlano) : 'A',
    fotos: Object.fromEntries(
      Object.entries(p.fotos ?? {})
        .filter(([k, f]) => TEXTO.test(k) && typeof f === 'string' && f.length <= 200)
        .slice(0, 120)
    ) as Record<string, string>,
    ...(p.usado === true ? { usado: true } : {}),
  };
}
