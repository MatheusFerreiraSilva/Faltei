// Junta o filme em um único HTML, para o dono assistir fora do app.
// Uso: node scripts/abertura-arquivo.mjs ../prototipo/abertura.html
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../public/abertura/', import.meta.url), le = (n) => readFileSync(new URL(n, P), 'utf8');
const TIPO = { webp: 'image/webp', woff2: 'font/woff2', mp3: 'audio/mpeg' };
const dado = (n) => `data:${TIPO[n.split('.').pop()]};base64,${readFileSync(new URL(n, P)).toString('base64')}`;
const js = ['marcos.js', 'cena.js', 'som.js', 'tocar.js'].map((n) => le(n).replace(/^import .*$/gm, '').replace(/^export /gm, '')).map((s, i) => (i > 1 ? (i === 2 ? `const { mesa, trilha } = (() => {${s}; return { mesa, trilha }; })();` : `{${s}}`) : s)).join('\n')
  .replace(/new URL\(s, import\.meta\.url\)\.href/, 's').replace(/'((?:mascote|mascote-lado)\.webp|voz\.mp3)'/g, (_, n) => `'${dado(n)}'`)
  // pré-visualizações bloqueiam fetch, até de dados embutidos
  .replace(/fetch\(('data:audio[^']+')\)\.then\(\(r\) => r\.arrayBuffer\(\)\)/, (_, d) => `Promise.resolve(Uint8Array.from(atob(${d}.split(',')[1]), (x) => x.charCodeAt(0)).buffer)`)
  .replace(/, location\.origin/g, ", '*'");
const html = le('index.html').replace('url(nunito.woff2)', () => `url(${dado('nunito.woff2')})`).replace('<script type="module" src="tocar.js"></script>', () => `<script type="module">${js}</script>`);
writeFileSync(process.argv[2], html); console.log(Math.round(html.length / 1024), 'KB');
