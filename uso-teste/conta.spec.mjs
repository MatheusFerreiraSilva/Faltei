// Com conta conectada e um banco que recusa por permissão, como quando as regras novas ainda não foram publicadas.
import { expect, test } from '@playwright/test';

test.use({ baseURL: 'http://localhost:4174' });

async function entrar(page, regras = 'antigas') {
  await page.addInitScript((r) => {
    localStorage.setItem('faltei_apresentacao', 'vista');
    localStorage.setItem('faltei_animacoes', 'nao');
    localStorage.setItem('faltei_termos_v1', '2026-12-25:ana');
    if (!localStorage.getItem('falsa_regras')) localStorage.setItem('falsa_regras', r);
  }, regras);
  await page.clock.install({ time: new Date('2026-11-18T10:00:00-03:00') });
  await page.goto('/');
  await page.getByRole('button', { name: '4º' }).click();
  await page.getByRole('button', { name: 'Adicionar 10 matérias' }).click();
  await expect(page.locator('.heroi').getByRole('heading', { level: 1 })).toHaveAccessibleName('8 horas');
}
const banco = (page, caminho) => page.evaluate((c) => JSON.parse(localStorage.getItem('falsa_banco'))[c], caminho);
const aba = (page, nome) => page.getByRole('navigation').getByRole('button', { name: nome }).click();
const recusa = (page) => page.getByText(/servidor recusou/);
const semiologia = (page) => page.locator('.escolher').getByRole('button', { name: /^Semiologia e Propedêutica do Adulto II/ });
async function planejar(page) {
  await aba(page, 'Grade');
  await page.getByRole('button', { name: 'Próximo semestre' }).click();
}

test('próxima grade: o servidor recusa e nada se perde; quando aceita, vai sozinha para a conta', async ({ page }) => {
  await entrar(page);
  await planejar(page);
  await page.locator('.escolher').getByRole('button', { name: '5º' }).click();
  await semiologia(page).click();
  await expect(page.getByText(/Salvo neste aparelho/)).toBeVisible();
  await expect(recusa(page)).toHaveCount(0);
  await expect(page.getByText('1 matéria', { exact: false }).first()).toBeVisible();
  expect(await banco(page, 'users/ana/config/planejamento')).toBeUndefined();

  await page.reload();
  await planejar(page);
  await expect(page.getByText('1 matéria', { exact: false }).first()).toBeVisible();

  await page.evaluate(() => localStorage.setItem('falsa_regras', 'novas'));
  await page.reload();
  await planejar(page);
  await expect(page.getByText('Salvo na sua conta')).toBeVisible();
  await expect.poll(async () => (await banco(page, 'users/ana/config/planejamento'))?.planos.A.length).toBe(1);
  expect(await page.evaluate(() => localStorage.getItem('faltei_reserva_ana'))).toBeNull();
});

test('limite por número de faltas: recusado, continua valendo aqui e vai para a conta depois', async ({ page }) => {
  await entrar(page);
  await aba(page, 'Matérias');
  await page.getByRole('button', { name: /Práticas Integradoras IV/ }).click();
  await page.getByRole('button', { name: 'Mudar a regra' }).click();
  await page.getByRole('button', { name: /número de faltas|vezes/i }).first().click();
  await page.getByRole('button', { name: 'Salvar regra' }).click();
  const regra = page.getByText(/2h por semana, posso faltar \d+ vezes/).first();
  await expect(regra).toBeVisible();
  await page.waitForTimeout(600);
  await expect(regra).toBeVisible();
  await expect(recusa(page)).toHaveCount(0);
  await page.evaluate(() => localStorage.setItem('falsa_regras', 'novas'));
  await page.reload();
  await expect
    .poll(() =>
      page.evaluate(
        () => Object.values(JSON.parse(localStorage.getItem('falsa_banco'))).filter((d) => d.regraModo === 'limite_fixo').length
      )
    )
    .toBe(1);
});

test('restaurar uma cópia traz de volta a regra da cópia, e a guardada aqui some', async ({ page }) => {
  await entrar(page);
  await page.getByRole('button', { name: 'Ajustes' }).click();
  const [arquivo] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Baixar cópia' }).click(),
  ]);
  const copia = await arquivo.path();
  await page.evaluate(() => {
    const id = Object.keys(JSON.parse(localStorage.getItem('falsa_banco'))).find((k) => k.includes('/materias/')).split('/').pop();
    const regras = { [id]: { regraModo: 'limite_fixo', limiteFaltas: 3 } };
    localStorage.setItem('faltei_reserva_ana', JSON.stringify({ regras }));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByLabel('Selecionar arquivo JSON de backup').setInputFiles(copia);
  await page.getByRole('button', { name: /Substituir/ }).click();
  await expect(page.getByText(/Cópia restaurada: 10 matérias/)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('faltei_reserva_ana'))).toBeNull();
});

test('faltar, desfazer e cadastrar prova gravam na conta mesmo com as regras antigas', async ({ page }) => {
  await entrar(page);
  const faltas = () =>
    page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('falsa_banco'))).filter((k) => k.includes('/faltas/')).length);
  await page.getByRole('button', { name: 'Faltei', exact: true }).click();
  await expect.poll(faltas).toBe(1);
  await page.getByRole('button', { name: /Desfazer/ }).first().click();
  await expect.poll(faltas).toBe(0);
  await aba(page, 'Calendário');
  await page.getByRole('button', { name: 'Adicionar', exact: true }).first().click();
  await page.getByLabel('Data').fill('2026-12-01');
  await page.getByRole('button', { name: 'Adicionar', exact: true }).last().click();
  await expect
    .poll(() => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('falsa_banco'))).filter((k) => k.includes('/eventos/')).length))
    .toBe(1);
  await expect(recusa(page)).toHaveCount(0);
});

test('achei um erro: recusado, fica guardado e vai na próxima abertura', async ({ page }) => {
  await entrar(page);
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('button', { name: 'Achei um erro no app' }).click();
  await page.getByLabel('Como é o certo?').fill('Toquei em salvar e nada aconteceu.');
  await page.getByRole('button', { name: 'Enviar aviso' }).click();
  await expect(page.getByText(/Aviso guardado/)).toBeVisible();
  await page.evaluate(() => localStorage.setItem('falsa_regras', 'novas'));
  await page.reload();
  await expect
    .poll(() => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('falsa_banco'))).filter((d) => d.status === 'aberto').length))
    .toBe(1);
});

test('com as regras publicadas, a próxima grade vai direto para a conta', async ({ page }) => {
  await entrar(page, 'novas');
  await planejar(page);
  await page.locator('.escolher').getByRole('button', { name: '5º' }).click();
  await semiologia(page).click();
  await expect(page.getByText('Salvo na sua conta')).toBeVisible();
  await expect.poll(async () => (await banco(page, 'users/ana/config/planejamento'))?.planos.A.length).toBe(1);
});
