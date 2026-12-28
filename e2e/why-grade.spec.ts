import { expect, test } from '@playwright/test';
import { importBackup, onboard, snap, writeDemoBackup } from './helpers';

test('tocar na letra explica a nota, sem perder o registro', async ({ page }) => {
  await onboard(page);
  await page.goto('./#/registrar');
  const input = page.getByRole('combobox');
  await input.fill('coca-cola, pão de queijo, creatina, zorbleque');
  await input.press('Enter');
  const why = page.getByRole('button', { name: /Ver o motivo da nota/ });
  // Suplemento e item não reconhecido não têm nota para explicar.
  await expect(page.locator('.item-row')).toHaveCount(4);
  await expect(why).toHaveCount(2);

  await page.getByRole('button', { name: /motivo da nota de Coca/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Por que a nota E?' });
  await expect(sheet).toContainText('avaliado como refrigerante');
  await expect(sheet).toContainText('Tem bastante açúcar.');
  await expect(sheet).toContainText('Ultraprocessados');
  await expect(sheet).toContainText('Água');
  await snap(page, 'why-refrigerante');
  await page.keyboard.press('Escape');
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('.item-row')).toHaveCount(4);

  // Classificado pela pessoa: a nota é a da categoria.
  await page.getByRole('button', { name: /Não reconhecido/ }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Doce ou sobremesa/ })
    .click();
  await page.getByRole('button', { name: /motivo da nota de Zorbleque/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Você classificou este alimento como');
  await snap(page, 'why-custom');
  await page.getByRole('dialog').getByRole('button', { name: 'Fechar' }).click();
  await snap(page, 'why-form');
  await page.getByRole('button', { name: 'Salvar refeição' }).click();
  await expect(page.getByRole('heading', { name: 'Olá, Pedro!' })).toBeVisible();

  await page.getByRole('link', { name: 'Histórico' }).click();
  await page.getByRole('link', { name: /Hoje/ }).first().click();
  await page.getByRole('button', { name: /motivo da nota de Pão de queijo/ }).click();
  await expect(page.getByRole('dialog', { name: 'Por que a nota D?' })).toBeVisible();
  await snap(page, 'why-day');
});

test('os alimentos mais frequentes do relatório também explicam a nota', async ({ page }) => {
  const { file } = await writeDemoBackup(1);
  await onboard(page);
  await importBackup(page, file);
  await page.goto('./#/relatorio');
  await page
    .locator('.top-foods')
    .getByRole('button', { name: /Ver o motivo da nota/ })
    .first()
    .click();
  await expect(page.getByRole('dialog', { name: /Por que a nota/ })).toBeVisible();
});
