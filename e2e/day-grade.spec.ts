import { expect, test } from '@playwright/test';
import { onboard, snap } from './helpers';

test('a nota de hoje aparece no início e só cobra as refeições que já passaram', async ({
  page,
}) => {
  // 8h em São Paulo.
  await page.clock.install({ time: new Date('2026-10-01T11:00:00Z') });
  await onboard(page);
  const today = page.getByRole('region', { name: 'Hoje' });
  await expect(today).not.toContainText('Nota');

  await page.getByRole('link', { name: 'Registrar refeição' }).first().click();
  const input = page.getByRole('combobox', { name: 'O que você comeu?' });
  await input.fill('café com leite, pão integral, mamão');
  await input.press('Enter');
  await page.getByRole('button', { name: 'Salvar refeição' }).click();

  await expect(today).toContainText('Nota até agora: Excelente · 85/100');
  await expect(today).toContainText('1 de 5 porções de frutas e verduras');
  await snap(page, '07-nota-inicio');

  // A mesma nota no dia e no histórico.
  await page.getByRole('link', { name: 'Ver dia' }).click();
  await expect(page.getByText('Nota até agora: Excelente · 85/100')).toBeVisible();
  await expect(page.getByText('O dia ainda não acabou')).toBeVisible();
  await snap(page, '07-nota-dia');
  await page.getByRole('link', { name: 'Histórico' }).click();
  const day = page.getByRole('link', { name: /Café com leite/ });
  await expect(day.getByRole('img', { name: /Nota A/ })).toBeVisible();

  // À noite, o almoço que faltou pesa; no dia seguinte, vale a nota do dia completo.
  await page.getByRole('link', { name: 'Início' }).click();
  await expect(today).toContainText('85/100');
  await page.clock.fastForward('11:00:00');
  await expect(today).toContainText('Nota até agora: Boa');
  await page.clock.fastForward('13:00:00');
  await expect(today).not.toContainText('Nota');
  await page.getByRole('link', { name: 'Histórico' }).click();
  await day.click();
  await expect(page.getByText('Nota do dia: Regular · 64/100')).toBeVisible();
  await expect(page.getByText('O dia ainda não acabou')).toHaveCount(0);
});
