// Refaz as imagens do README com telas reais do app. Antes: `npm run build` e
// `npm install --no-save @playwright/test`. Depois: `node docs/imagens/gerar.mjs`.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const pasta = new URL('.', import.meta.url);
const caminho = (nome) => decodeURIComponent(new URL(nome, pasta).pathname).replace(/^\/(\w:)/, '$1');
const uri = (nome, tipo) => `data:${tipo};base64,${readFileSync(caminho(nome)).toString('base64')}`;

const servidor = await preview({ preview: { port: 4174, strictPort: true, host: 'localhost' } });
const navegador = await chromium.launch(
  process.env.NAVEGADOR ? { executablePath: process.env.NAVEGADOR } : { channel: 'chrome' }
);

const abrirRegra = async (page) => {
  await page.getByRole('button', { name: /Práticas Integradoras IV/ }).click();
  await page.getByRole('button', { name: 'Mudar a regra' }).click();
  await page.getByText('Por número de faltas').click();
};
const TELAS = [
  ['hoje', 'hoje'],
  ['materias', 'materias'],
  ['regra', 'materias', abrirRegra],
  ['simulador', 'simulador', (p) => p.getByRole('button', { name: 'Emendar o feriado' }).click()],
];

async function fotografar([nome, aba, acao], colorScheme) {
  const contexto = await navegador.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1.5,
    colorScheme,
    hasTouch: true,
    isMobile: true,
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  });
  const page = await contexto.newPage();
  await page.addInitScript(() => {
    localStorage.setItem('faltei_apresentacao', 'vista');
    localStorage.setItem('faltei_animacoes', 'sim');
  });
  await page.clock.install({ time: new Date('2026-11-18T10:00:00-03:00') });
  await page.goto(`http://localhost:4174/?autostart=1&tab=${aba}`);
  await page.getByRole('navigation').first().waitFor();
  await page.waitForTimeout(1500);
  await acao?.(page);
  await page.waitForTimeout(1500);
  const tela = (await page.screenshot()).toString('base64');
  await page.goto('about:blank');
  // Cantos arredondados com fundo transparente, para servir aos dois temas do GitHub.
  await page.setContent(
    `<meta name="viewport" content="width=device-width,initial-scale=1"><style>*{margin:0}body{background:transparent}img{width:390px;height:844px;border-radius:44px;display:block}</style><img src="data:image/png;base64,${tela}">`
  );
  await page.screenshot({
    path: caminho(`${nome}-${colorScheme === 'dark' ? 'escuro' : 'claro'}.png`),
    omitBackground: true,
  });
  await contexto.close();
}
for (const tema of ['light', 'dark']) for (let i = 0; i < TELAS.length; i += 2)
    await Promise.all(TELAS.slice(i, i + 2).map((t) => fotografar(t, tema)));

const capa = await navegador.newPage({ viewport: { width: 1600, height: 860 }, deviceScaleFactor: 1.25 });
await capa.setContent(`<style>
@font-face{font-family:Nunito;font-weight:200 1000;src:url(${uri('../../node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2', 'font/woff2')})}
*{margin:0;box-sizing:border-box}
body{width:1600px;height:860px;background:#BFE3D0;color:#0E1A59;font-family:Nunito;position:relative;overflow:hidden}
h1{position:absolute;left:96px;top:84px;font-size:196px;line-height:.9;font-weight:900;letter-spacing:-.045em}
h1 i{font-style:normal;color:#EC1580}
p{position:absolute;left:104px;top:292px;font-size:46px;line-height:1.15;font-weight:800;letter-spacing:-.015em;width:640px}
svg{position:absolute;left:250px;top:452px;width:440px;overflow:visible}
img{position:absolute;width:352px;border-radius:44px;box-shadow:0 0 0 9px #0E1A59,0 40px 70px -20px #0e1a5966}
</style>
<h1>Faltei<i>.</i></h1><p>Quanto ainda dá para faltar, matéria por matéria.</p>
<svg viewBox="0 0 1255 1508"><image href="${uri('mascote.webp', 'image/webp')}" width="1255" height="1508"/>
<g stroke="#fff" stroke-width="154" stroke-linecap="round"><path d="M342 884V1000"/><path d="M912 884V1000"/></g></svg>
<img src="${uri('hoje-claro.png', 'image/png')}" style="left:846px;top:78px">
<img src="${uri('materias-escuro.png', 'image/png')}" style="left:1206px;top:190px">`);
await capa.evaluate(() => document.fonts.ready);
await capa.waitForTimeout(300);
await capa.screenshot({ path: caminho('capa.jpg'), type: 'jpeg', quality: 88 });

await navegador.close();
await servidor.close();
process.exit(0);
