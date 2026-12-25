// Refaz os ícones do app a partir do mascote: `node docs/imagens/icones.mjs` (precisa do sharp, instalado com --no-save).
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const raiz = new URL('../../', import.meta.url);
const ler = (c) => readFileSync(new URL(c, raiz));
const png = (await sharp(ler('src/visual/mascote.webp')).png().toBuffer()).toString('base64');
const olhos = '<g stroke="#fff" stroke-width="154" stroke-linecap="round"><path d="M342 884V1000"/><path d="M912 884V1000"/></g>';
// O corpo cabe no círculo central de 80%, a área que o Android nunca corta.
const icone = (canto) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><clipPath id="c"><rect width="512" height="512" rx="${canto}"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="512" height="512" fill="#BFE3D0"/>
<path d="M0 372q64-30 128 0t128 0 128 0 128 0V512H0Z" fill="#8090F0"/>
<svg x="126" y="86" width="260" height="312" viewBox="0 0 1255 1508"><image href="data:image/png;base64,${png}" width="1255" height="1508"/>${olhos}</svg>
<path d="M0 392q64 28 128 0t128 0 128 0 128 0V512H0Z" fill="#4152BD" fill-opacity=".93"/></g></svg>`;
const gravar = (svg, lado, nome) =>
  sharp(Buffer.from(svg), { density: 144 }).resize(lado).png({ palette: true, quality: 92 }).toFile(decodeURIComponent(new URL(`public/${nome}`, raiz).pathname).replace(/^\/(\w:)/, '$1'));
// O Android pinta o selo da notificação de uma cor só: vale apenas o contorno, com os olhos vazados.
const alfa = await sharp(ler('src/visual/mascote.webp')).resize(80, 88, { fit: 'inside' }).ensureAlpha().extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
const selo = await sharp({ create: { width: alfa.info.width, height: alfa.info.height, channels: 3, background: '#fff' } })
  .joinChannel(alfa.data, { raw: { width: alfa.info.width, height: alfa.info.height, channels: 1 } }).png().toBuffer();
const furos = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${alfa.info.width}" height="${alfa.info.height}" viewBox="0 0 1255 1508">${olhos}</svg>`);
const vazado = await sharp(selo).composite([{ input: furos, blend: 'dest-out' }]).png().toBuffer();
await Promise.all([
  gravar(icone(0), 192, 'pwa-192x192.png'),
  gravar(icone(0), 512, 'pwa-512x512.png'),
  gravar(icone(0), 180, 'apple-touch-icon.png'),
  gravar(icone(116), 64, 'favicon.png'),
  sharp({ create: { width: 96, height: 96, channels: 4, background: '#0000' } }).composite([{ input: vazado }]).png()
    .toFile(decodeURIComponent(new URL('public/badge-96x96.png', raiz).pathname).replace(/^\/(\w:)/, '$1')),
]);
