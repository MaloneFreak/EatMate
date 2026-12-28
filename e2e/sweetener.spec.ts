import { expect, test } from '@playwright/test';
import { onboard } from './helpers';

test('mel e açúcar explicam a nota E ao registrar; café com mel é um item só', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/registrar');
  const input = page.getByRole('combobox');
  const items = page.locator('.item-row');
  const why = page.getByText('É quase só açúcar, por isso o E.');

  await input.fill('café com mel');
  await input.press('Enter');
  await expect(items).toHaveCount(1);
  await expect(items.getByRole('img', { name: /Nota C/ })).toBeVisible();
  await expect(why).toHaveCount(0);

  await input.fill('mel, açúcar');
  await input.press('Enter');
  await expect(items).toHaveCount(3);
  await expect(why).toHaveCount(2);
});
