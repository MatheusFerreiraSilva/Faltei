import { CatalogoDisciplina, SemestreConfig } from '../types/domain';
import { choques } from './planejar';
import { momentoDoSemestre } from './semestre';

/** Datas do Calendário Acadêmico 2027, em docs/CALENDARIO.md. São sugestão: o administrador confere antes de abrir. */
const SUGESTOES: Record<string, Pick<SemestreConfig, 'dataInicio' | 'dataFim' | 'feriados'>> = {
  '2027.1': {
    dataInicio: '2027-03-01',
    dataFim: '2027-07-07',
    feriados: [
      { data: '2027-03-26', nome: 'Paixão de Cristo' },
      { data: '2027-04-21', nome: 'Tiradentes' },
      { data: '2027-04-23', nome: 'São Jorge' },
      { data: '2027-05-01', nome: 'Dia do Trabalho' },
      { data: '2027-05-27', nome: 'Corpus Christi' },
    ],
  },
  '2027.2': {
    dataInicio: '2027-08-16',
    dataFim: '2027-12-11',
    feriados: [
      { data: '2027-09-07', nome: 'Independência' },
      { data: '2027-10-12', nome: 'Nossa Senhora Aparecida' },
      { data: '2027-10-28', nome: 'Dia do Servidor' },
      { data: '2027-11-02', nome: 'Finados' },
      { data: '2027-11-15', nome: 'Proclamação da República' },
      { data: '2027-11-20', nome: 'Consciência Negra' },
    ],
  },
};

export const proximoId = (id: string) => {
  const [ano, parte] = id.split('.').map(Number);
  return parte === 1 ? `${ano}.2` : `${ano + 1}.1`;
};
export function rascunhoDoProximo(atual: SemestreConfig): SemestreConfig {
  const id = proximoId(atual.id);
  const s = SUGESTOES[id];
  return { id, nome: `${id}, Medicina UNIRIO`, dataInicio: s?.dataInicio ?? '', dataFim: s?.dataFim ?? '', feriados: s?.feriados ?? [] };
}

/** Primeiro erro que impediria um semestre de funcionar, ou `null`. */
export function erroDoSemestre(s: SemestreConfig): string | null {
  if (!/^\d{4}\.[12]$/.test(s.id)) return 'O semestre se escreve como 2027.1.';
  if (!s.dataInicio || !s.dataFim) return 'Preencha o primeiro e o último dia de aula.';
  if (s.dataFim <= s.dataInicio) return 'O último dia de aula precisa vir depois do primeiro.';
  const dias = (Date.parse(s.dataFim) - Date.parse(s.dataInicio)) / 86_400_000;
  if (dias < 60 || dias > 200) return 'Um semestre tem entre 2 e 6 meses. Confira as datas.';
  if (s.feriados.length > 60) return 'São no máximo 60 dias sem aula.';
  const fora = s.feriados.find((f) => f.data < s.dataInicio || f.data > s.dataFim);
  if (fora) return `${fora.nome} (${fora.data.split('-').reverse().join('/')}) está fora do semestre.`;
  return null;
}

export function erroDaDisciplina(d: CatalogoDisciplina, catalogo: CatalogoDisciplina[]): string | null {
  const nome = d.nome.trim().toLowerCase();
  if (nome.length < 2) return 'Escreva o nome da matéria.';
  if (catalogo.some((c) => c.id !== d.id && c.nome.trim().toLowerCase() === nome)) return 'Já existe uma matéria com esse nome.';
  if (!(d.cargaHorariaTotal >= 1 && d.cargaHorariaTotal <= 1000)) return 'A carga horária vai de 1 a 1000 horas.';
  if (d.horarios.length === 0) return 'Ponha pelo menos um horário.';
  if (d.horarios.some((h) => !h.horarioInicio || h.horarioFim <= h.horarioInicio)) return 'Em cada horário, o fim vem depois do começo.';
  return null;
}

export interface Checagem {
  ok: boolean;
  titulo: string;
  texto: string;
}
/** O que o administrador precisa saber ao abrir a tela. Só olha dados públicos, nunca os de alunos. */
export function checar(semestre: SemestreConfig, catalogo: CatalogoDisciplina[], hoje: string): Checagem[] {
  const data = (iso: string) => iso.split('-').reverse().join('/');
  const momento = momentoDoSemestre(semestre, hoje);
  const deOutro = catalogo.filter((c) => c.semestreId !== semestre.id).length;
  const semSala = catalogo.filter((c) => !c.local.trim() && !c.horarios.some((h) => h.local)).length;
  const obrigatorias = catalogo.filter((c) => c.periodo !== 'optativa');
  const batem = obrigatorias.flatMap((a, i) =>
    obrigatorias.slice(i + 1).filter((b) => b.periodo === a.periodo && choques(a, b).length > 0).map((b) => `${a.nome} e ${b.nome}`)
  );
  return [
    momento === 'encerrado'
      ? { ok: false, titulo: `${semestre.id} já terminou`, texto: `As aulas foram até ${data(semestre.dataFim)}. O Simulador fica fechado até você abrir ${proximoId(semestre.id)}.` }
      : { ok: true, titulo: `${semestre.id} está ${momento === 'antes' ? 'pronto para começar' : 'em andamento'}`, texto: `De ${data(semestre.dataInicio)} a ${data(semestre.dataFim)}, com ${semestre.feriados.length} dias sem aula.` },
    deOutro > 0
      ? { ok: false, titulo: 'Catálogo de outro semestre', texto: `${deOutro} de ${catalogo.length} matérias não são de ${semestre.id}.` }
      : { ok: true, titulo: `${catalogo.length} matérias no catálogo`, texto: `Todas de ${semestre.id}.` },
    ...(batem.length > 0
      ? [{ ok: false, titulo: batem.length === 1 ? 'Um horário bate no mesmo período' : `${batem.length} horários batem no mesmo período`, texto: `${batem.slice(0, 3).join('; ')}${batem.length > 3 ? '…' : ''}. Pode ser turma dividida ou erro.` }]
      : []),
    ...(semSala > 0 ? [{ ok: false, titulo: semSala === 1 ? '1 matéria sem sala' : `${semSala} matérias sem sala`, texto: 'O aluno vê o horário, mas não o lugar.' }] : []),
  ];
}

export interface AvisoGeral {
  id: string;
  texto: string;
  /** Último dia em que aparece. */
  ate: string;
}
export const MAX_AVISO = 240;
export const avisoVale = (a: AvisoGeral | null, hoje: string): a is AvisoGeral =>
  Boolean(a && a.texto && a.ate >= hoje);
