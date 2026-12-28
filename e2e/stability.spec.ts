import { expect, test, type Page } from '@playwright/test';
import { importBackup, onboard, todayInTimeZone, writeBackup, writeDemoBackup } from './helpers';

const foodInput = (page: Page) => page.getByRole('combobox', { name: 'O que você comeu?' });
const save = (page: Page) => page.getByRole('button', { name: 'Salvar refeição' });

test('salvar registra também o que ficou escrito no campo', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/registrar?refeicao=almoco');
  await foodInput(page).fill('arroz');
  await foodInput(page).press('Enter');
  await foodInput(page).fill('feijão e 2 ovos');
  await save(page).click();
  await expect(page.getByText('Almoço registrado!')).toBeVisible();
  await page.getByRole('link', { name: 'Histórico' }).click();
  await page.getByRole('link', { name: /Hoje/ }).click();
  for (const food of ['Arroz', 'Feijão', 'Ovo · 2']) {
    await expect(page.getByRole('listitem').filter({ hasText: food }).first()).toBeVisible();
  }
});

test('salvar sem nenhum alimento reconhecível mostra o motivo e não sai da tela', async ({
  page,
}) => {
  await onboard(page);
  await page.goto('./#/registrar');
  await expect(save(page)).toBeDisabled();
  await foodInput(page).fill('não comi arroz');
  await save(page).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(foodInput(page)).toHaveValue('não comi arroz');
});

test('voltar com uma pergunta aberta fecha a pergunta', async ({ page }) => {
  await onboard(page);
  await page.getByRole('link', { name: 'Perfil' }).click();
  await page.getByRole('button', { name: /Apagar todos/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Olá, Pedro!' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

test('ao abrir, o histórico e os relatórios não dizem que estão vazios', async ({ page }) => {
  await onboard(page);
  const { file, lastDay } = await writeDemoBackup(8);
  await importBackup(page, file);
  await page.addInitScript(() => {
    const flashes: string[] = [];
    Object.assign(window, { flashes });
    new MutationObserver(() => {
      const text = document.body?.innerText ?? '';
      for (const empty of ['Nenhum registro ainda', 'Nenhum relatório salvo ainda']) {
        if (text.includes(empty)) flashes.push(empty);
      }
    }).observe(document, { childList: true, subtree: true, characterData: true });
  });
  for (const [route, ready] of [
    ['historico', '.day-card'],
    ['relatorios', '.report-card'],
  ] as const) {
    await page.goto('about:blank');
    await page.goto(`./#/${route}`);
    await page.locator(ready).first().waitFor();
    expect(await page.evaluate(() => (window as unknown as { flashes: string[] }).flashes)).toEqual(
      [],
    );
  }
  // "Gerar relatório de outros dias" começa no último dia com registro, e não em hoje.
  await expect(page.locator('input[type=date]')).toHaveValue(lastDay);
});

test('se o banco do aparelho não abrir, o app avisa e oferece recarregar', async ({ page }) => {
  await onboard(page);
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => new EventTarget() as IDBOpenDBRequest;
  });
  await page.reload();
  await expect(page.getByText('Algo deu errado')).toBeVisible({ timeout: 12_000 });
  await expect(page.getByRole('link', { name: 'Recarregar o app' })).toBeVisible();
});

test('importar um backup antigo não desfaz o que foi corrigido depois', async ({ page }) => {
  await onboard(page);
  const at = Date.now() - 24 * 60 * 60 * 1000;
  const file = await writeBackup([
    {
      id: 'almoco-1',
      date: todayInTimeZone(),
      type: 'almoco',
      items: [{ id: 'item-1', name: 'Arroz', foodId: 'arroz' }],
      createdAt: at,
      updatedAt: at,
    },
  ]);
  await importBackup(page, file);
  await page.goto('./#/registrar/almoco-1');
  await foodInput(page).fill('feijão');
  await foodInput(page).press('Enter');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByText('Alterações salvas!')).toBeVisible();
  await page.goto('./#/');
  await importBackup(page, file);
  await page.getByRole('link', { name: 'Histórico' }).click();
  await expect(page.locator('.day-card-items')).toHaveText('Arroz, Feijão');
});

test('o app procura uma versão nova quando volta a aparecer', async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => {
    const counter = { checks: 0 };
    Object.assign(window, { counter });
    ServiceWorkerRegistration.prototype.update = function () {
      counter.checks++;
      return Promise.resolve(this);
    };
  });
  await onboard(page);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  const checks = () =>
    page.evaluate(() => {
      document.dispatchEvent(new Event('visibilitychange'));
      return (window as unknown as { counter: { checks: number } }).counter.checks;
    });
  const before = await checks();
  await page.clock.fastForward('02:00:00');
  await expect.poll(checks).toBe(before + 1);
  expect(await checks()).toBe(before + 1);
});
