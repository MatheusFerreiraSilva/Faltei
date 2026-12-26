import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const DIA_DE_AULA = '2026-11-18T10:00:00-03:00';
const FERIADO = '2026-11-20T10:00:00-03:00';
const FERIAS = '2026-12-25T10:00:00-03:00';

async function abrir(page, quando, aba = 'hoje', { animacoes = 'nao', apresentacao = true } = {}) {
  const erros = [];
  await page.addInitScript(
    ([mov, vista]) => {
      if (mov && !localStorage.getItem('faltei_animacoes')) localStorage.setItem('faltei_animacoes', mov);
      if (vista) localStorage.setItem('faltei_apresentacao', 'vista');
    },
    [animacoes, apresentacao]
  );
  page.on('pageerror', (e) => erros.push(e.message));
  await page.clock.install({ time: new Date(quando) });
  await page.goto(`/?autostart=1&tab=${aba}`);
  await expect(page.getByRole('navigation').first()).toBeVisible();
  return erros;
}
const saldo = (page) => page.locator('.heroi').getByRole('heading', { level: 1 });
const faltei = (page) => page.getByRole('button', { name: 'Faltei', exact: true });

test('registra a falta e desfaz', async ({ page }) => {
  const erros = await abrir(page, DIA_DE_AULA);
  await expect(saldo(page)).toHaveAccessibleName('8 horas');
  await faltei(page).click();
  await expect(saldo(page)).toHaveAccessibleName('6 horas');
  await page.getByRole('button', { name: /Desfazer/ }).first().click();
  await expect(saldo(page)).toHaveAccessibleName('8 horas');
  expect(erros).toEqual([]);
});

test('abre e registra sem internet, e guarda ao recarregar', async ({ page, context }) => {
  await abrir(page, DIA_DE_AULA);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.reload();
  await faltei(page).click();
  await expect(saldo(page)).toHaveAccessibleName('6 horas');
  await page.reload();
  await expect(saldo(page)).toHaveAccessibleName('6 horas');
});

test('feriado e férias não oferecem falta', async ({ page, browser }) => {
  await abrir(page, FERIADO);
  await expect(page.getByRole('heading', { name: 'Feriado' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Próxima aula' })).toBeVisible();
  await expect(faltei(page)).toHaveCount(0);

  const outra = await browser.newPage();
  await abrir(outra, FERIAS);
  await expect(outra.getByRole('heading', { name: 'Como você terminou' })).toBeVisible();
  await expect(faltei(outra)).toHaveCount(0);
  await outra.close();
});

test('regra por número de faltas fica salva', async ({ page }) => {
  await abrir(page, DIA_DE_AULA, 'materias');
  const cartao = page.getByRole('button', { name: /Práticas Integradoras IV/ });
  await cartao.click();
  await page.getByRole('button', { name: 'Mudar a regra' }).click();
  await page.getByRole('button', { name: 'Usar 3 faltas' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Seu saldo passa de 8h para 3 faltas.' })).toBeVisible();
  await page.getByRole('button', { name: 'Salvar regra' }).click();
  await expect(page.getByText('2h por semana, posso faltar 3 vezes').first()).toBeVisible();
  await page.reload();
  await expect(cartao).toHaveAccessibleName(/3 faltas/);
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
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await expect(page.getByRole('heading', { name: 'Semestres anteriores' })).toBeVisible();
  await expect(page.getByText('3 matérias')).toBeVisible();
});

test('backup mostra a prévia antes de substituir', async ({ page }) => {
  await abrir(page, DIA_DE_AULA);
  await page.getByRole('button', { name: 'Ajustes' }).click();
  const [baixado] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Baixar cópia' }).click(),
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
  await expect(page.getByText('Cópia restaurada: 2 matérias')).toBeVisible();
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
  await expect(saldo(page)).toHaveAccessibleName('8 horas');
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

test('acerta faltas de dias anteriores sem sair do Hoje', async ({ page }) => {
  await abrir(page, DIA_DE_AULA);
  const dias = page.getByRole('group', { name: 'Escolher o dia' });
  await dias.getByRole('button', { name: /^Seg, 9\/11/ }).click();
  await expect(page.getByRole('heading', { name: 'Segunda, 9/11' })).toBeVisible();
  await expect(saldo(page)).toHaveAccessibleName('10 horas');
  await faltei(page).click();
  await expect(saldo(page)).toHaveAccessibleName('6 horas');
  await expect(dias.getByRole('button', { name: 'Seg, 9/11, com falta' })).toBeVisible();
  // Dois dias depois, com as mesmas setas.
  await page.getByRole('button', { name: 'Próximo dia' }).click();
  await expect(page.getByRole('heading', { name: 'Terça, 10/11' })).toBeVisible();
  await page.getByRole('main').getByRole('button', { name: 'Hoje', exact: true }).click();
  await expect(saldo(page)).toHaveAccessibleName('8 horas');
  await page.reload();
  await expect(dias.getByRole('button', { name: 'Seg, 9/11, com falta' })).toBeVisible();
});

test('desfazer do aviso devolve um dia de dois turnos ao que era', async ({ page }) => {
  await abrir(page, '2026-11-19T18:00:00-03:00');
  await expect(page.getByRole('button', { name: /^Semiologia/ })).toHaveAttribute('aria-expanded', 'true');
  await faltei(page).click();
  await page.getByRole('button', { name: /^Só a tarde/ }).click();
  await expect(saldo(page)).toHaveAccessibleName('21,5 horas');
  await page.getByRole('button', { name: 'Faltei também de manhã' }).click();
  await expect(saldo(page)).toHaveAccessibleName('19,5 horas');
  await page.getByRole('status').getByRole('button', { name: 'Desfazer' }).click();
  await expect(saldo(page)).toHaveAccessibleName('21,5 horas');
});

test('resumo da semana mostra a falta recém-registrada', async ({ page }) => {
  await abrir(page, DIA_DE_AULA);
  await expect(page.getByText('Nenhuma falta nesta semana')).toBeVisible();
  await faltei(page).click();
  await page.getByRole('button', { name: /1 falta nesta semana/ }).click();
  const resumo = page.getByRole('dialog', { name: 'Resumo da semana' });
  await expect(resumo.getByRole('heading', { name: '1 falta' })).toBeVisible();
  await resumo.getByRole('button', { name: 'Próximo' }).click();
  await expect(resumo.getByRole('heading', { name: 'Olho nesta' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(resumo).toHaveCount(0);
});

test('simulador marca as faltas e o aviso desfaz todas', async ({ page }) => {
  await abrir(page, DIA_DE_AULA, 'simulador');
  await page.getByRole('button', { name: /^Seg, 23\/11/ }).click();
  await page.getByRole('button', { name: /^Qua, 25\/11/ }).click();
  await page.getByRole('button', { name: 'Marcar essas 2 faltas' }).click();
  await expect(page.getByText('2 faltas marcadas')).toBeVisible();
  const total = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('faltei_preview_state_v1')).faltas.length);
  await expect.poll(total).toBe(6);
  await page.getByRole('status').getByRole('button', { name: 'Desfazer' }).click();
  await expect.poll(total).toBe(4);
});

test('adiciona uma prova pelo calendário', async ({ page }) => {
  await abrir(page, DIA_DE_AULA, 'calendario');
  await page.getByRole('button', { name: '26 de novembro', exact: true }).click();
  await page.getByRole('button', { name: 'Adicionar prova' }).click();
  await page.getByLabel('Matéria').selectOption({ label: 'Psicologia Médica' });
  await page.getByRole('button', { name: 'Adicionar', exact: true }).last().click();
  await page.getByRole('button', { name: '26 de novembro, prova ou entrega' }).click();
  await expect(page.getByRole('dialog').getByText('Prova de Psicologia Médica')).toBeVisible();
});

test('primeira grade: escolhe o período e já vê o saldo', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('faltei_apresentacao', 'vista');
    localStorage.setItem('faltei_animacoes', 'nao');
  });
  await page.clock.install({ time: new Date(DIA_DE_AULA) });
  await page.goto('/');
  await page.getByRole('button', { name: 'Explorar sem conta' }).click();
  await page.getByRole('button', { name: '4º' }).click();
  await page.getByRole('button', { name: 'Adicionar 10 matérias' }).click();
  await expect(saldo(page)).toHaveAccessibleName('8 horas');
});

test('grade com matérias de vários períodos: as marcas de cada um ficam', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('faltei_apresentacao', 'vista');
    localStorage.setItem('faltei_animacoes', 'nao');
  });
  await page.clock.install({ time: new Date(DIA_DE_AULA) });
  await page.goto('/');
  await page.getByRole('button', { name: 'Explorar sem conta' }).click();
  await page.getByRole('button', { name: '4º' }).click();
  await page.getByRole('button', { name: 'Desmarcar todas' }).click();
  await page.getByRole('button', { name: /^Farmacologia I/ }).click();
  await page.getByRole('button', { name: '3º' }).click();
  await page.getByRole('button', { name: /^Parasitologia/ }).click();
  await page.getByRole('button', { name: '6º' }).click();
  await page.getByRole('button', { name: /^Nefrologia/ }).click();
  await expect(page.getByRole('button', { name: '4º, 1 marcada' })).toBeVisible();
  await page.getByRole('button', { name: 'Adicionar 3 matérias de 3 períodos' }).click();
  await expect(page.getByRole('status').getByText('3 matérias na sua grade')).toBeVisible();
});

test('próximo semestre: três períodos, choque, pré-requisito e troca, sem tocar no saldo', async ({ page }) => {
  await abrir(page, DIA_DE_AULA, 'grade');
  const guardado = () =>
    page.evaluate(() => {
      const s = JSON.parse(localStorage.getItem('faltei_preview_state_v1'));
      return { materias: s.materias.length, faltas: s.faltas.length, plano: s.planejamento };
    });
  const antes = await guardado();
  await page.getByRole('button', { name: 'Próximo semestre' }).click();
  await expect(page.getByRole('heading', { name: 'Grade de 2027.1' })).toBeVisible();
  await page.getByRole('button', { name: /O que você já passou/ }).click();
  await page.getByRole('group', { name: 'Passei em tudo até o período' }).getByRole('button', { name: '3º' }).click();
  await page.getByRole('button', { name: 'Pronto' }).click();
  await expect(page.getByText('Você já passou em 23 matérias')).toBeVisible();

  const lista = page.locator('.escolher');
  await lista.getByRole('button', { name: '5º' }).click();
  await lista.getByRole('button', { name: /^Semiologia e Propedêutica do Adulto II/ }).click();
  await expect(page.getByRole('heading', { name: 'Cabe, se passar' })).toBeVisible();
  await lista.getByRole('button', { name: '6º' }).click();
  const angio = lista.getByRole('button', { name: /^Angiologia/ });
  // O aviso vem antes da escolha, e não impede.
  await expect(angio).toContainText('Bate com Semiologia e Propedêutica do Adulto II, segunda das 9h às 10h');
  await expect(angio).toContainText('Antes, faça Técnica Operatória e Cirurgia Experimental');
  await angio.click();
  await expect(page.getByRole('heading', { name: '1 horário bate' })).toBeVisible();

  await page.locator('.avisosP').getByRole('button', { name: /^Angiologia/ }).click();
  await page.getByRole('button', { name: 'Trocar por Técnica Operatória e Cirurgia Experimental' }).click();
  await expect(page.getByRole('heading', { name: 'Cabe, se passar' })).toBeVisible();
  await page.getByRole('button', { name: 'Copiar para B' }).click();
  await expect(page.getByRole('group', { name: 'Versões da grade' }).getByRole('button', { name: /^B/ })).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  const depois = await guardado();
  expect([depois.materias, depois.faltas]).toEqual([antes.materias, antes.faltas]);
  expect(depois.plano.planos.A).toEqual(depois.plano.planos.B);
  await page.reload();
  await page.getByRole('button', { name: 'Próximo semestre' }).click();
  await expect(page.getByText('Você já passou em 23 matérias')).toBeVisible();
});

test('quando sai o horário oficial, mostra o que mudou e a grade entra com um toque', async ({ page }) => {
  await abrir(page, DIA_DE_AULA, 'grade');
  await page.getByRole('button', { name: 'Próximo semestre' }).click();
  const lista = page.locator('.escolher');
  await lista.getByRole('button', { name: '5º' }).click();
  await lista.getByRole('button', { name: /^Farmacologia II/ }).click();
  await lista.getByRole('button', { name: /^Patologia Clínica II/ }).click();
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('faltei_preview_state_v1'));
    s.semestre = { id: '2027.1', nome: '2027.1', dataInicio: '2026-11-01', dataFim: '2027-06-30', feriados: [] };
    s.planejamento.fotos['farmacologia-ii'] = '108:0010:00';
    localStorage.setItem('faltei_preview_state_v1', JSON.stringify(s));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Próximo semestre' }).click();
  await expect(page.getByText('1 matéria sua mudou de horário: Farmacologia II.')).toBeVisible();
  await page.getByRole('button', { name: 'Entendi' }).click();
  await expect(page.getByText('O horário oficial saiu')).toBeHidden();
  await page.getByRole('button', { name: 'Usar a grade A em 2027.1' }).click();
  await expect(page.getByText('2 matérias na grade de 2027.1')).toBeVisible();
  await expect(page.locator('.semana .bl')).toHaveCount(3);
  await page.getByRole('button', { name: 'Próximo semestre' }).click();
  await expect(page.getByRole('heading', { name: 'Grade de 2027.2' })).toBeVisible();
});

/** Abre o app com uma conta já conectada, sem falar com o Google de verdade. */
async function abrirComConta(page, conta) {
  const { apiKey } = JSON.parse(await readFile(new URL('../firebase-applet-config.json', import.meta.url), 'utf8'));
  await page.context().route(/googleapis\.com|google\.com|gstatic\.com/, (r) => r.abort());
  await page.addInitScript(
    ([chave, c]) => {
      localStorage.setItem('faltei_apresentacao', 'vista');
      localStorage.setItem('faltei_animacoes', 'nao');
      if (sessionStorage.getItem('conta')) return;
      sessionStorage.setItem('conta', '1');
      localStorage.setItem(
        `firebase:authUser:${chave}:[DEFAULT]`,
        JSON.stringify({
          isAnonymous: false,
          providerData: [],
          stsTokenManager: { refreshToken: 'x', accessToken: 'x', expirationTime: Date.now() + 9e9 },
          createdAt: '1',
          lastLoginAt: '1',
          apiKey: chave,
          appName: '[DEFAULT]',
          ...c,
        })
      );
    },
    [apiKey, conta]
  );
  await page.goto('/');
}

test('conta de outro domínio não entra e recebe explicação', async ({ page }) => {
  await abrirComConta(page, { uid: 'eva', email: 'eva@gmail.com', emailVerified: true });
  await expect(page.getByRole('heading', { name: 'Use sua conta da UNIRIO' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('button', { name: 'Trocar conta' })).toBeVisible();
  await expect(page.getByRole('navigation')).toHaveCount(0);
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page.getByRole('button', { name: 'Entrar com a conta UNIRIO' })).toBeVisible();
});

test('e-mail por confirmar segura a entrada', async ({ page }) => {
  await abrirComConta(page, { uid: 'eva', email: 'eva@edu.unirio.br', emailVerified: false });
  await expect(page.getByRole('heading', { name: 'Confirme seu e-mail' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('navigation')).toHaveCount(0);
});

test('conta da UNIRIO lê o resumo dos termos, aceita e entra; na volta não pergunta de novo', async ({ page }) => {
  await abrirComConta(page, { uid: 'eva', email: 'eva@edu.unirio.br', emailVerified: true });
  await expect(page.getByRole('heading', { name: 'Antes de começar' })).toBeVisible({ timeout: 20_000 });
  await page.getByRole('button', { name: 'Privacidade' }).click();
  await expect(page.getByRole('heading', { name: 'Quem tem acesso' })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: 'Li e aceito' }).click();
  await expect(page.getByRole('navigation').first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole('navigation').first()).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('heading', { name: 'Antes de começar' })).toHaveCount(0);
});

test('apagar os dados pede certeza e limpa o aparelho', async ({ page }) => {
  await abrir(page, DIA_DE_AULA);
  await page.getByRole('button', { name: 'Ajustes' }).first().click();
  await page.getByRole('button', { name: 'Apagar os dados deste aparelho' }).click();
  const apagar = page.getByRole('button', { name: 'Apagar tudo' });
  await expect(apagar).toBeDisabled();
  await page.getByRole('button', { name: 'Entendi que é para sempre' }).click();
  await apagar.click();
  await expect(page.getByRole('button', { name: /Entrar com a conta UNIRIO|Continuar no navegador/ })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('faltei_preview_state_v1'))).toBeNull();
});

test('leva provas e aulas para a agenda do aparelho', async ({ page }) => {
  await abrir(page, DIA_DE_AULA, 'calendario');
  await page.getByRole('button', { name: 'Levar para a agenda do celular' }).click();
  await page.getByRole('button', { name: /^Aulas da semana/ }).click();
  const baixa = page.waitForEvent('download');
  await page.getByRole('dialog').getByRole('button', { name: 'Levar para a agenda' }).click();
  const arquivo = await baixa;
  expect(arquivo.suggestedFilename()).toBe('faltei-2026.2.ics');
  const texto = await readFile(await arquivo.path(), 'utf8');
  expect(texto).toContain('BEGIN:VCALENDAR');
  expect(texto).toContain('RRULE:FREQ=WEEKLY');
  expect(texto).toContain('BEGIN:VALARM');
});

test('aparelho com animações desligadas pergunta uma vez, e a escolha vale', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abrir(page, DIA_DE_AULA, 'hoje', { animacoes: null });
  await expect(page.locator('html')).toHaveAttribute('data-mov', 'nao');
  await page.getByRole('button', { name: 'Ativar animações' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-mov', 'sim');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-mov', 'sim');
  await expect(page.getByRole('button', { name: 'Ativar animações' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('button', { name: 'Desligadas' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-mov', 'nao');
});

test('no celular, o convite para instalar vem antes da entrada, uma vez só', async ({ browser }) => {
  const contexto = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await contexto.newPage();
  await page.goto('/');
  await page.getByRole('button', { name: 'Continuar no navegador' }).click();
  await expect(page.getByRole('button', { name: 'Entrar com a conta UNIRIO' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Entrar com a conta UNIRIO' })).toBeVisible();
  await contexto.close();
});

test('atalhos do computador: F registra e Z desfaz', async ({ page }) => {
  await abrir(page, DIA_DE_AULA);
  await expect(saldo(page)).toHaveAccessibleName('8 horas');
  await page.keyboard.press('f');
  await expect(saldo(page)).toHaveAccessibleName('6 horas');
  await page.keyboard.press('z');
  await expect(saldo(page)).toHaveAccessibleName('8 horas');
});

test('apresentação toca na primeira vez e pode ser pulada', async ({ page }) => {
  await abrir(page, DIA_DE_AULA, 'hoje', { animacoes: 'sim', apresentacao: false });
  await page.frameLocator('iframe').getByRole('button', { name: 'Pular' }).click();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(saldo(page)).toHaveAccessibleName('8 horas');
  await page.reload();
  await expect(faltei(page)).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('sem conta, recarregar volta para as matérias e não para a entrada', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('faltei_apresentacao', 'vista');
    localStorage.setItem('faltei_animacoes', 'nao');
  });
  await page.clock.install({ time: new Date(DIA_DE_AULA) });
  await page.goto('/');
  await page.getByRole('button', { name: 'Explorar sem conta' }).click();
  await page.getByRole('button', { name: '4º' }).click();
  await page.getByRole('button', { name: 'Adicionar 10 matérias' }).click();
  await faltei(page).click();
  await expect(saldo(page)).toHaveAccessibleName('6 horas');
  await page.reload();
  await expect(saldo(page)).toHaveAccessibleName('6 horas');
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await expect(page.getByRole('button', { name: /^Administração/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Entrar na conta' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Explorar sem conta' })).toBeVisible();
});

test('semestre encerrado: o simulador leva à próxima grade, que avisa que salvou', async ({ page }) => {
  await abrir(page, FERIAS, 'simulador');
  await page.getByRole('button', { name: 'Montar a grade de 2027.1' }).click();
  const lista = page.locator('.escolher');
  await lista.getByRole('button', { name: '5º' }).click();
  await lista.getByRole('button', { name: /^Semiologia e Propedêutica do Adulto II/ }).click();
  await expect(page.getByText('Salvo neste aparelho')).toBeVisible();
});

test('regra aceita carga quebrada', async ({ page }) => {
  await abrir(page, DIA_DE_AULA, 'materias');
  await page.getByRole('button', { name: /Práticas Integradoras IV/ }).click();
  await page.getByRole('button', { name: 'Mudar a regra' }).click();
  await page.getByLabel('Carga horária total').fill('37.5');
  await page.getByRole('button', { name: 'Salvar regra' }).click();
  await expect(page.getByText('Posso faltar 25% de 37,5h').first()).toBeVisible();
});

test('a URL de administrador não abre nada no app publicado', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('faltei_apresentacao', 'vista'));
  await page.goto('/?autostart=1&admin=1');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await expect(page.getByRole('heading', { name: 'Seus dados' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Administração/ })).toHaveCount(0);
});

test('passar do limite pede confirmação antes de marcar', async ({ page }) => {
  await abrir(page, DIA_DE_AULA, 'simulador');
  await page.getByRole('button', { name: 'Outras datas' }).click();
  await page.getByLabel('Do dia').fill('2026-11-23');
  await page.getByLabel('Até').fill('2026-12-04');
  await page.getByRole('button', { name: 'Simular', exact: true }).click();
  const marcar = page.getByRole('button', { name: 'Marcar essas 20 faltas' });
  await marcar.click();
  const aviso = page.getByRole('dialog', { name: 'Isso passa do limite' });
  await expect(aviso.getByText('Farmacologia I: 3h acima do limite')).toBeVisible();
  await aviso.getByRole('button', { name: 'Rever os dias' }).click();
  await expect(marcar).toBeVisible();
  await marcar.click();
  await aviso.getByRole('button', { name: 'Marcar mesmo assim' }).click();
  await expect(page.getByText('20 faltas marcadas')).toBeVisible();
});

/** Troca Farmacologia I de terça para quinta no catálogo guardado no aparelho. */
async function mudarCatalogo(page) {
  await abrir(page, DIA_DE_AULA);
  await expect(page.getByText('O horário mudou')).toHaveCount(0);
  await page.evaluate(() => {
    const K = 'faltei_preview_state_v1';
    const s = JSON.parse(localStorage.getItem(K));
    const doCatalogo = s.materias.map(({ id: _, ...m }) => ({
      ...m,
      id: m.catalogoId,
      horarios: m.horarios.map((h) => ({ ...h, diaSemana: m.nome === 'Farmacologia I' ? 4 : h.diaSemana })),
    }));
    // O app descarta catálogo de 2026.2 sem esta matéria, por ser de versão antiga.
    s.catalogo = [...doCatalogo, { ...doCatalogo[0], id: 'unirio_2026_2_p3_praticas_saude_3_unificada', nome: 'Outra' }];
    localStorage.setItem(K, JSON.stringify(s));
  });
  await page.reload();
}
test('horário que mudou: a pessoa vê o antes e o depois e atualiza sem perder faltas', async ({ page }) => {
  await mudarCatalogo(page);
  const mudou = page.getByRole('region', { name: 'Horário que mudou' });
  await expect(mudou.getByText(/^Ter 8h às 12h/)).toBeVisible();
  await expect(mudou.getByText(/^Qui 8h às 12h/)).toBeVisible();
  await mudou.getByRole('button', { name: 'Atualizar' }).click();
  await expect(mudou).toHaveCount(0);
  await page.reload();
  await expect(mudou).toHaveCount(0);
  await page.getByRole('navigation').getByRole('button', { name: 'Matérias' }).click();
  await expect(page.getByRole('button', { name: /Farmacologia I\b.*5/ }).first()).toBeVisible();
});
test('horário que mudou: manter o meu não pergunta de novo', async ({ page }) => {
  await mudarCatalogo(page);
  await page.getByRole('button', { name: 'Manter o meu' }).click();
  await expect(page.getByRole('region', { name: 'Horário que mudou' })).toHaveCount(0);
  await page.reload();
  await expect(saldo(page)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Horário que mudou' })).toHaveCount(0);
});

test('achei um erro: sem conta, explica como avisar', async ({ page }) => {
  await abrir(page, DIA_DE_AULA);
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('button', { name: 'Achei um erro no app' }).click();
  await expect(page.getByText(/entre com a conta UNIRIO/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Enviar aviso' })).toHaveCount(0);
});

test('teclado: o primeiro Tab leva direto à aula', async ({ page }) => {
  await abrir(page, DIA_DE_AULA);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Ir para a aula de agora' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(faltei(page)).toBeFocused();
});

test('letra do aparelho em dobro: cresce e nada sai pelo lado', async ({ page }) => {
  await abrir(page, DIA_DE_AULA);
  await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
  await expect(page.locator('.aula strong').first()).toHaveCSS('font-size', '40px');
  for (const aba of ['Hoje', 'Calendário', 'Matérias', 'Simulador', 'Grade']) {
    await page.getByRole('navigation').getByRole('button', { name: aba }).click();
    await page.waitForTimeout(200);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), aba).toBeLessThanOrEqual(0);
  }
});

test('entrada promete privacidade', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('faltei_apresentacao', 'vista'));
  await page.goto('/');
  await expect(page.getByText('Suas faltas são só suas.')).toBeVisible();
});

test('o filme toca, pausa e tem versão parada para quem desligou as animações', async ({ page }) => {
  await abrir(page, DIA_DE_AULA, 'hoje', { animacoes: 'nao', apresentacao: false });
  await expect(page.locator('iframe')).toHaveAttribute('src', '/abertura/index.html?parado');
  const filme = page.frameLocator('iframe');
  await filme.getByRole('button', { name: 'Sem som' }).click();
  await expect(filme.getByText('Faltar faz parte.')).toBeVisible();
  await filme.getByRole('button', { name: 'Pausar' }).click();
  await expect(filme.getByRole('button', { name: 'Continuar' })).toBeVisible();
  await filme.getByRole('button', { name: 'Pular' }).click();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('o filme não entra na instalação do app', async ({ request }) => {
  expect(await (await request.get('/sw.js')).text()).not.toContain('abertura/cena.js');
});

test('primeira falta de todas ensina a desfazer', async ({ page }) => {
  await abrir(page, DIA_DE_AULA);
  await expect(saldo(page)).toBeVisible();
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('faltei_preview_state_v1'));
    s.faltas = [];
    localStorage.setItem('faltei_preview_state_v1', JSON.stringify(s));
  });
  await page.reload();
  await faltei(page).click();
  await expect(page.getByText('Errou? É só desfazer')).toBeVisible();
});

/** Deixa a matéria do topo a uma aula do zero. */
async function quaseNoZero(page) {
  await faltei(page).click();
  await expect(saldo(page)).toHaveAccessibleName('6 horas');
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('faltei_preview_state_v1'));
    const i = s.faltas.findIndex((f) => f.data === '2026-11-18');
    const [f] = s.faltas.splice(i, 1);
    for (const data of ['2026-08-19', '2026-08-26', '2026-09-02']) s.faltas.push({ ...f, id: `${f.materiaId}_${data}`, data });
    localStorage.setItem('faltei_preview_state_v1', JSON.stringify(s));
  });
  await page.reload();
  await expect(saldo(page)).toHaveAccessibleName('2 horas');
}

for (const animacoes of ['sim', 'nao'])
  test(`saldo zerado: a cena avisa, um toque fecha e a falta continua, animações: ${animacoes}`, async ({ page }) => {
    const erros = await abrir(page, DIA_DE_AULA, 'hoje', { animacoes });
    await quaseNoZero(page);
    await faltei(page).click();
    const cena = page.getByRole('dialog', { name: 'Não dá mais para faltar' });
    await expect(cena).toBeVisible();
    await expect(cena.getByRole('button', { name: 'Desfazer' })).toBeVisible();
    await cena.click({ position: { x: 60, y: 120 } });
    await expect(cena).toHaveCount(0);
    await expect(saldo(page)).toHaveAccessibleName('0 horas');
    expect(erros).toEqual([]);
  });

test('cenas desligadas em Ajustes não aparecem', async ({ page }) => {
  await abrir(page, DIA_DE_AULA, 'hoje', { animacoes: 'sim' });
  await quaseNoZero(page);
  await page.getByRole('button', { name: 'Ajustes' }).click();
  await page.getByRole('group', { name: 'Cenas curtas' }).getByRole('button', { name: 'Nenhuma' }).click();
  await page.getByRole('button', { name: 'Fechar ajustes' }).click();
  await faltei(page).click();
  await expect(saldo(page)).toHaveAccessibleName('0 horas');
  await expect(page.locator('dialog.cena')).toHaveCount(0);
});

test('fim do semestre: a cena toca uma vez só', async ({ page }) => {
  await abrir(page, FERIAS, 'hoje', { animacoes: 'sim' });
  await expect(page.locator('dialog.c-fim')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog.c-fim')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Como você terminou' })).toBeVisible();
  await expect(page.locator('dialog.c-fim')).toHaveCount(0);
});

test('primeira grade com animação: as matérias se encaixam no rastro', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('faltei_apresentacao', 'vista');
    localStorage.setItem('faltei_animacoes', 'sim');
  });
  await page.clock.install({ time: new Date(DIA_DE_AULA) });
  await page.goto('/');
  await page.getByRole('button', { name: 'Explorar sem conta' }).click();
  await page.getByRole('button', { name: '4º' }).click();
  await page.getByRole('button', { name: 'Adicionar 10 matérias' }).click();
  await expect(page.locator('dialog.c-grade').getByText('e mais 4')).toBeVisible();
  await expect(page.locator('dialog.c-grade')).toHaveCount(0);
  await expect(saldo(page)).toHaveAccessibleName('8 horas');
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
