import { expect, test } from '@playwright/test';
import { onboard, snap } from './helpers';

test('o que a pessoa não comeu fica fora, e as metades contam', async ({ page }) => {
  await onboard(page);
  await page.getByRole('link', { name: /Ceia/ }).click();
  const input = page.getByRole('combobox', { name: 'O que você comeu?' });

  await input.fill('não comi arroz');
  await expect(page.getByRole('option')).toHaveCount(0);
  await input.press('Enter');
  await expect(page.getByRole('alert')).toContainText('Entendi que você não comeu isso');
  await snap(page, '07-nao-comi');

  await input.fill('não comi arroz nem feijão, só salada e metade de um abacate');
  await input.press('Enter');
  const items = page.getByRole('list', { name: 'Itens da refeição' }).getByRole('listitem');
  await expect(items).toHaveCount(2);
  await expect(items.nth(0)).toContainText('Salada');
  await expect(items.nth(1)).toContainText('Abacate');
  await expect(page.getByLabel('Quantidade de Abacate')).toHaveValue('metade');
  await snap(page, '07-metade');
});
