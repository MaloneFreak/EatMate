import { expect, test, type Page } from '@playwright/test';
import { addDays } from '../src/domain/dates';
import type { Meal } from '../src/domain/types';
import { importBackup, onboard, snap, todayInTimeZone, writeBackup } from './helpers';

const daysAgo = (n: number) => addDays(todayInTimeZone(), -n);

/** Registros de uma versão antiga do app, que não reconhecia estes alimentos. */
async function importOldMeals(page: Page) {
  const meal = (n: number, names: string[]): Meal => ({
    id: `antiga-${n}`,
    date: daysAgo(n),
    type: 'almoco',
    items: names.map((name, i) => ({
      id: `${n}-${i}`,
      name,
      ...(name === 'Arroz' ? { foodId: 'arroz' } : {}),
    })),
    createdAt: 1,
    updatedAt: 1,
  });
  const file = await writeBackup([
    meal(3, ['Arroz', 'Tapioca']),
    meal(2, ['Tapioca', 'Macarao', 'Quitute da vovó']),
    meal(1, ['Arroz', '2 fatias de abacaxi']),
  ]);
  await onboard(page);
  await importBackup(page, file);
  await page.getByRole('link', { name: 'Início' }).click();
}

test('alimentos antigos sem classificação são conferidos e entram na nota', async ({ page }) => {
  await importOldMeals(page);
  const card = page.getByRole('region', { name: 'Mais alimentos reconhecidos' });
  await expect(card).toContainText('3 alimentos do seu histórico estavam sem classificação.');
  await snap(page, '09-releitura');

  await card.getByRole('button', { name: 'Conferir' }).click();
  const sheet = page.getByRole('dialog', { name: 'Atualizar o histórico' });
  await expect(sheet.getByRole('checkbox')).toHaveCount(3);
  await expect(sheet.getByText('2 vezes')).toBeVisible();
  await expect(sheet.getByText('Você escreveu “Macarao”')).toBeVisible();
  // O que não estiver certo fica como estava.
  await sheet.getByRole('checkbox', { name: /Macarrão/ }).uncheck();
  await snap(page, '09-releitura-lista');
  await sheet.getByRole('button', { name: 'Atualizar 2 alimentos' }).click();
  await expect(page.getByText('Histórico atualizado com 2 alimentos.')).toBeVisible();
  await expect(sheet).toHaveCount(0);
  await expect(card).toHaveCount(0);

  await page.goto(`./#/historico/${daysAgo(2)}`);
  const items = page.locator('.food-line');
  await expect(items.filter({ hasText: 'Tapioca' }).getByRole('img')).toHaveAccessibleName(/Nota/);
  await expect(items.filter({ hasText: 'Macarao' })).toContainText('?');
  await expect(page.getByText('2 sem classificação')).toBeVisible();
  await page.goto(`./#/historico/${daysAgo(1)}`);
  await expect(items.filter({ hasText: 'Abacaxi' })).toContainText('2 fatias');

  // O que foi recusado não volta a ser oferecido.
  await page.goto('./#/');
  await page.reload();
  await page.getByRole('heading', { name: 'Olá, Pedro!' }).waitFor();
  await page.waitForTimeout(500);
  await expect(card).toHaveCount(0);
});

test('deixar o histórico como está, e voltar atrás', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await importOldMeals(page);
  const card = page.getByRole('region', { name: 'Mais alimentos reconhecidos' });
  await card.getByRole('button', { name: 'Conferir' }).click();
  await snap(page, '09-releitura-320');
  const overflow = await page.evaluate(() => {
    const sheet = document.querySelector('.sheet')!;
    return sheet.scrollWidth - sheet.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(0);
  await page.keyboard.press('Escape');

  await card.getByRole('button', { name: 'Deixar como está' }).click();
  await expect(card).toHaveCount(0);
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(card).toBeVisible();
});

test('a correção que a pessoa recusou ao registrar não é oferecida depois', async ({ page }) => {
  await onboard(page);
  await page.getByRole('link', { name: 'Registrar refeição' }).first().click();
  const input = page.getByRole('combobox', { name: 'O que você comeu?' });
  await input.fill('macarao');
  await input.press('Enter');
  await page.getByRole('button', { name: /^Não é isso/ }).click();
  await page.getByRole('button', { name: 'Salvar refeição' }).click();
  await page.getByRole('heading', { name: 'Olá, Pedro!' }).waitFor();
  await page.waitForTimeout(500);
  await expect(page.getByRole('region', { name: 'Mais alimentos reconhecidos' })).toHaveCount(0);
});
