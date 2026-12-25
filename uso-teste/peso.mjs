// Falha se o código da primeira tela passar do limite. Rode depois de `npm run build`.
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const LIMITE_KB = 180;
const html = readFileSync('dist/index.html', 'utf8');
const arquivos = [...new Set(html.match(/\/assets\/[^"]+\.(?:js|css)/g))];
const total = arquivos.reduce((soma, a) => soma + gzipSync(readFileSync(`dist${a}`)).length, 0) / 1024;
console.log(`Primeira tela: ${total.toFixed(0)} KB comprimidos (limite ${LIMITE_KB})`);
if (arquivos.length === 0 || total > LIMITE_KB) process.exit(1);
