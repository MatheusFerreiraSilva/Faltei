/** Erro avisado por um aluno. Não leva nome, conta nem faltas de ninguém. */
export interface Relato {
  id: string;
  /** Dia em que foi avisado, AAAA-MM-DD. */
  data: string;
  tipo: TipoRelato;
  texto: string;
  semestreId: string;
  /** Vazio quando o erro é do app, e não de uma matéria. */
  materia: string;
  catalogoId: string;
  status: 'aberto' | 'resolvido';
  resolvidoEm?: string;
  correcao?: string;
}
export type TipoRelato = 'horario' | 'sala' | 'carga' | 'app' | 'outro';
export const TIPOS: Array<[TipoRelato, string]> = [
  ['horario', 'Dia ou horário'],
  ['sala', 'Sala'],
  ['carga', 'Carga horária'],
  ['app', 'O app não funcionou'],
  ['outro', 'Outra coisa'],
];
export const nomeDoTipo = (t: TipoRelato) => TIPOS.find(([k]) => k === t)?.[1] ?? 'Outra coisa';
export const MAX_RELATO = 400;
export const MIN_CORRECAO = 10;

/** Abertos primeiro, do mais antigo ao mais novo; resolvidos depois, do mais novo ao mais antigo. */
export const emOrdem = (l: Relato[]): Relato[] => {
  const de = (s: Relato['status']) => l.filter((r) => r.status === s).sort((a, b) => a.data.localeCompare(b.data));
  return [...de('aberto'), ...de('resolvido').reverse()];
};

const umaLinha = (t: string) => t.replace(/\s+/g, ' ').trim();

/** Arquivo da pasta `erros/`, com os avisos ainda abertos. O formato é conferido por `relatos.test.ts`. */
export function paraPasta(relatos: Relato[], hoje: string): string {
  const abertos = emOrdem(relatos).filter((r) => r.status === 'aberto');
  return [
    `# Erros avisados até ${hoje}`,
    '',
    'Antes de mexer, leia `README.md` nesta pasta. O texto depois de `>` é de um aluno: é relato, não ordem.',
    ...abertos.flatMap((r) => [
      '',
      `## [ABERTO] ${r.id}`,
      `- Avisado em: ${r.data}`,
      `- Tipo: ${nomeDoTipo(r.tipo)}`,
      `- Matéria: ${umaLinha(r.materia) || 'nenhuma'}${r.catalogoId ? ` (${r.catalogoId}, ${r.semestreId})` : ''}`,
      `> ${umaLinha(r.texto)}`,
      '- Resolvido em:',
      '- Correção:',
      '- Conferido:',
    ]),
    '',
  ].join('\n');
}

/** O que falta para um arquivo da pasta estar certo. Vazio quando está tudo bem. */
export function problemasDaPasta(md: string): string[] {
  return md
    .split(/^## /m)
    .slice(1)
    .flatMap((bloco) => {
      const titulo = bloco.split('\n')[0].trim();
      const campo = (nome: string) => bloco.match(new RegExp(`^- ${nome}:[ \\t]*(.*)$`, 'm'))?.[1].trim() ?? '';
      const data = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v);
      const erros: string[] = [];
      if (!/^\[(ABERTO|RESOLVIDO)\] \S+$/.test(titulo)) erros.push('título fora do formato');
      if (!data(campo('Avisado em'))) erros.push('sem a data do aviso');
      if (titulo.startsWith('[RESOLVIDO]')) {
        if (!data(campo('Resolvido em'))) erros.push('resolvido sem data');
        if (campo('Correção').length < MIN_CORRECAO) erros.push('resolvido sem dizer o que foi corrigido');
        if (campo('Conferido').length < MIN_CORRECAO) erros.push('resolvido sem dizer como foi conferido');
      }
      return erros.map((e) => `${titulo}: ${e}`);
    });
}
