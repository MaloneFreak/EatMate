import { expect, test } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { FoodIndex } from '../src/domain/foodIndex';
import { periodFingerprint } from '../src/domain/periods';
import { buildReport } from '../src/domain/report';
import { importBackup, onboard, snap, writeDemoBackup } from './helpers';

test('a quantidade muda a qualidade da refeição e as porções aparecem no dia', async ({ page }) => {
  await onboard(page);
  await page
    .getByRole('link', { name: /Registrar refeição/ })
    .first()
    .click();
  const input = page.getByRole('combobox');
  await input.fill('arroz, feijão, salada, 1 lata de coca');
  await input.press('Enter');

  const quality = page.locator('.meal-quality .grade');
  await expect(quality).toHaveText('B');
  await page.getByLabel('Quantidade de Coca').fill('4 latas');
  await expect(quality).toHaveText('C');
  await snap(page, 'porcoes-registro');

  await page.getByRole('button', { name: 'Salvar refeição' }).click();
  await page.getByRole('link', { name: 'Ver dia' }).click();
  await expect(page.getByText('1,3 porção de frutas e verduras')).toBeVisible();
  await snap(page, 'porcoes-dia');
});

test('relatório feito com o cálculo antigo explica por que está desatualizado', async ({
  page,
}) => {
  const { file, firstDay, lastDay } = await writeDemoBackup(1);
  const backup = JSON.parse(await readFile(file, 'utf8'));
  const index = new FoodIndex();
  const period = { start: firstDay, end: lastDay };
  const fingerprint = periodFingerprint(backup.meals, index, period);
  backup.settings.weekAnchor = firstDay;
  backup.reports = [
    {
      id: 'antigo',
      kind: 'semanal',
      weekNumber: 1,
      startDate: period.start,
      endDate: period.end,
      generatedAt: Date.now(),
      fingerprint: fingerprint.replace(/^v\d+-/, 'v1-'),
      data: buildReport({ meals: backup.meals, index, period, profileName: 'Pedro' }),
    },
  ];
  await writeFile(file, JSON.stringify(backup));

  await onboard(page);
  await importBackup(page, file);
  await page.getByRole('link', { name: 'Relatórios' }).click();
  await page.getByRole('link', { name: /Semana 1/ }).click();
  const notice = page.getByText(/O cálculo da nota mudou/);
  await expect(notice).toBeVisible();
  await snap(page, 'relatorio-calculo-antigo');
  await page.getByRole('button', { name: 'Gerar novamente' }).click();
  await expect(notice).toBeHidden();
});

test('suplementos são reconhecidos, mas ficam sem nota', async ({ page }) => {
  await onboard(page);
  await page
    .getByRole('link', { name: /Registrar refeição/ })
    .first()
    .click();
  const input = page.getByRole('combobox');
  const quality = page.locator('.meal-quality .grade');
  await input.fill('arroz, feijão, frango, salada');
  await input.press('Enter');
  const before = await quality.textContent();

  await input.fill('5 g de creatina');
  await input.press('Enter');
  const row = page.locator('.item-row').filter({ hasText: 'Creatina' });
  await expect(row).toContainText('Suplementos · Sem nota');
  await expect(row.locator('.grade')).toHaveText('–');
  await expect(quality).toHaveText(before!);
  await snap(page, 'suplemento-registro');

  // Um suplemento que o app não conhece pode ser classificado na hora.
  await input.fill('Xarope do Zé');
  await input.press('Enter');
  const unknown = page.locator('.item-row').filter({ hasText: 'Xarope do Zé' });
  await unknown.getByRole('button', { name: /classificar/i }).click();
  await page.getByRole('button', { name: /Suplemento/ }).click();
  await expect(unknown).toContainText('Sem nota');

  await page.getByRole('button', { name: 'Salvar refeição' }).click();
  await page.getByRole('link', { name: 'Ver dia' }).click();
  await expect(page.locator('.food-line').filter({ hasText: 'Creatina' })).toBeVisible();
  await snap(page, 'suplemento-dia');
});
