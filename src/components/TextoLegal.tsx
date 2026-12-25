import React from 'react';
import privacidade from '../../docs/juridico/PRIVACIDADE.md?raw';
import termos from '../../docs/juridico/TERMOS.md?raw';
import { CONTATO } from '../utils/acesso';
import { Icone } from '../visual/Icone';
import { Janela } from '../visual/Janela';

export type Documento = 'termos' | 'privacidade';
const TEXTOS: Record<Documento, string> = { termos, privacidade };

/** Negrito e links. Link interno do repositório vira texto simples. */
function trechos(s: string): React.ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/).map((t, i) => {
    if (t.startsWith('**')) return <b key={i}>{trechos(t.slice(2, -2))}</b>;
    const link = t.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (!link) return t;
    return link[2].startsWith('https://') ? (
      <a key={i} href={link[2]} target="_blank" rel="noreferrer">
        {link[1]}
      </a>
    ) : (
      link[1]
    );
  });
}
const celulas = (linha: string) =>
  linha
    .split('|')
    .slice(1, -1)
    .map((c) => c.trim());

/** Os textos vivem só em `docs/juridico`; aqui entra o pouco de Markdown que eles usam. */
function blocos(md: string): React.ReactNode[] {
  return md
    .replace(/\r\n/g, '\n')
    .replace(/\*?\*?\[canal a definir\]\*?\*?/g, CONTATO ?? 'endereço ainda a publicar')
    .replace(/`/g, '')
    .trim()
    .split(/\n{2,}|\n(?=#)|(?<=^#.*)\n/m)
    .map((b, i) => {
      if (b.startsWith('# ')) return null;
      if (b.startsWith('## ')) return <h2 key={i}>{b.slice(3)}</h2>;
      const linhas = b.split('\n');
      if (b.startsWith('- '))
        return (
          <ul key={i}>
            {linhas.map((l) => (
              <li key={l}>{trechos(l.slice(2))}</li>
            ))}
          </ul>
        );
      if (b.startsWith('|')) {
        const [topo, , ...resto] = linhas;
        return (
          <table key={i}>
            <thead>
              <tr>
                {celulas(topo).map((c) => (
                  <th key={c} scope="col">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {resto.map((l) => (
                <tr key={l}>
                  {celulas(l).map((c) => (
                    <td key={c}>{trechos(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        );
      }
      return <p key={i}>{trechos(linhas.join(' '))}</p>;
    });
}

const TextoLegal: React.FC<{ qual: Documento; onFechar: () => void }> = ({ qual, onFechar }) => {
  const titulo = qual === 'termos' ? 'Termos de uso' : 'Privacidade';
  return (
    <Janela classe="cheia" rotulo={titulo} onFechar={onFechar}>
      <article className="pag legal">
        <header>
          <h1 tabIndex={-1} data-foco style={{ outline: 'none' }}>
            {titulo}
          </h1>
          <button type="button" className="redondo" aria-label="Fechar" onClick={onFechar}>
            <Icone nome="fecha" />
          </button>
        </header>
        {blocos(TEXTOS[qual])}
      </article>
    </Janela>
  );
};
export default TextoLegal;
