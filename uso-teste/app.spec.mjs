import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const DIA_DE_AULA = '2026-11-18T10:00:00-03:00';
const FERIADO = '2026-11-20T10:00:00-03:00';
const FERIAS = '2026-12-25T10:00:00-03:00';

async function abrir(page, quando, aba = 'hoje') {
  const erros = [];
  page.on('pageerror', (e) => erros.push(e.message));
  await page.clock.install({ time: new Date(quando) });
  await page.goto(`/?autostart=1&tab=${aba}`);
  await expect(page.getByRole('navigation').first()).toBeVisible();
  return erros;
}
const saldo = (page) => page.getByText(/^Sobra /).first();

test('registra a falta e desfaz', async ({ page }) => {
  const erros = await abrir(page, DIA_DE_AULA);
  await expect(saldo(page)).toHaveText('Sobra 8h');
  await page.getByRole('button', { name: /^Faltei \(/ }).click();
  await expect(saldo(page)).toHaveText('Sobra 6h');
  await page.getByRole('button', { name: /Desfazer/ }).first().click();
  await expect(saldo(page)).toHaveText('Sobra 8h');
  expect(erros).toEqual([]);
});

test('abre e registra sem internet, e guarda ao recarregar', async ({ page, context }) => {
  await abrir(page, DIA_DE_AULA);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: /^Faltei \(/ }).click();
  await expect(saldo(page)).toHaveText('Sobra 6h');
  await page.reload();
  await expect(saldo(page)).toHaveText('Sobra 6h');
});

test('feriado e férias não oferecem falta', async ({ page, browser }) => {
  await abrir(page, FERIADO);
  await expect(page.getByText(/^Feriado: /)).toBeVisible();
  await expect(page.getByText(/^Próxima aula: /)).toBeVisible();
  await expect(page.getByRole('button', { name: /^Faltei \(/ })).toHaveCount(0);

  const outra = await browser.newPage();
  await abrir(outra, FERIAS);
  await expect(outra.getByRole('heading', { name: 'Como você terminou' })).toBeVisible();
  await expect(outra.getByRole('button', { name: /^Faltei \(/ })).toHaveCount(0);
  await outra.close();
});

test('regra por número de faltas fica salva', async ({ page }) => {
  await abrir(page, DIA_DE_AULA, 'materias');
  const cartao = page.getByRole('button', { name: /Práticas Integradoras IV/ });
  await cartao.click();
  await page.getByRole('button', { name: /regra/i }).first().click();
  await page.getByRole('button', { name: 'Usar 3 faltas' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Seu saldo passa de 8h para 3 faltas.' })).toBeVisible();
  await page.getByRole('button', { name: 'Salvar regra' }).click();
  await expect(page.getByText('2h por semana, posso faltar 3 vezes').first()).toBeVisible();
  await page.reload();
  await expect(cartao).toContainText('0 de 3 faltas');
});

test('virada de semestre guarda as matérias antigas', async ({ page }) => {
  await abrir(page, DIA_DE_AULA);
  await page.evaluate(() => {
    const chave = 'faltei_preview_state_v1';
    const estado = JSON.parse(localStorage.getItem(chave));
    estado.materias.slice(0, 3).forEach((m) => (m.semestreId = '2026.1'));
    localStorage.setItem(chave, JSON.stringify(estado));
  });
  await page.reload();
  await page.getByRole('button', { name: /Configurações da conta/ }).click();
  await expect(page.getByRole('heading', { name: 'Semestres anteriores' })).toBeVisible();
  await expect(page.getByText('3 matérias')).toBeVisible();
});

test('backup mostra a prévia antes de substituir', async ({ page }) => {
  await abrir(page, DIA_DE_AULA);
  await page.getByRole('button', { name: /Configurações da conta/ }).click();
  const [baixado] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: /Exportar Backup/ }).click(),
  ]);
  const conteudo = JSON.parse(await readFile(await baixado.path(), 'utf8'));
  conteudo.materias = conteudo.materias.slice(0, 2);
  const arquivo = {
    name: 'b.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(conteudo)),
  };
  const escolher = () => page.getByLabel('Selecionar arquivo JSON de backup').setInputFiles(arquivo);
  await escolher();
  await expect(page.getByRole('row', { name: /Matérias 10 2/ })).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('row', { name: /Matérias/ })).toHaveCount(0);
  await escolher();
  await page.getByRole('button', { name: 'Substituir' }).click();
  await expect(page.getByText(/Backup restaurado: 2 matéria/)).toBeVisible();
});

test('conta já usada abre na hora, só para leitura, mesmo sem o Firebase', async ({ page }) => {
  await abrir(page, DIA_DE_AULA);
  await page.evaluate(() => {
    const estado = JSON.parse(localStorage.getItem('faltei_preview_state_v1'));
    localStorage.setItem('faltei_copia_conta_v1', JSON.stringify({ ...estado, uid: 'aluno' }));
  });
  await page.context().route(/firebase-.*\.js/, (r) => r.abort());
  await page.evaluate(async () => {
    for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
    for (const c of await caches.keys()) await caches.delete(c);
  });
  await page.goto('/');
  await expect(page.getByText('Abrindo sua conta…')).toBeVisible();
  await expect(saldo(page)).toHaveText('Sobra 8h');
  await expect(page.locator('[inert]')).toHaveCount(1);
});

test('sair da conta apaga a cópia do aparelho', async ({ page }) => {
  await abrir(page, DIA_DE_AULA);
  await page.evaluate(() =>
    localStorage.setItem(
      'faltei_copia_conta_v1',
      JSON.stringify({ uid: 'aluno', materias: [], faltas: [] })
    )
  );
  // Sem sessão no Firebase, o app conclui que ninguém está conectado.
  await page.goto('/');
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('faltei_copia_conta_v1')))
    .toBeNull();
});

for (const [largura, altura] of [[360, 740], [390, 844], [820, 1180], [1440, 900]]) {
  for (const colorScheme of ['light', 'dark']) {
    test(`cinco abas em ${largura}px, ${colorScheme}, sem erro nem rolagem lateral`, async ({ page }) => {
      await page.setViewportSize({ width: largura, height: altura });
      await page.emulateMedia({ colorScheme });
      const erros = await abrir(page, DIA_DE_AULA);
      for (const aba of ['Calendário', 'Matérias', 'Simulador', 'Grade', 'Hoje']) {
        await page.getByRole('navigation').getByRole('button', { name: new RegExp(aba) }).click();
        await expect(page.getByText('Carregando...')).toHaveCount(0);
        const sobra = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth
        );
        expect(sobra, aba).toBeLessThanOrEqual(0);
      }
      expect(erros).toEqual([]);
    });
  }
}
