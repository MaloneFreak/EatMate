import { expect, test } from '@playwright/test';
import { importBackup, onboard, writeDemoBackup } from './helpers';

test('o relatório sugere trocas do que se repetiu, e a tela inicial leva até elas', async ({
  page,
}) => {
  // Um dia ímpar desde 1º de janeiro de 2026: a dica do dia é uma troca (ver `swapOfTheDay`).
  const day = Math.floor((Date.now() - Date.UTC(2026, 0, 1)) / 86_400_000);
  const noon = new Date();
  noon.setUTCHours(15, 0, 0, 0);
  const backup = await writeDemoBackup(1);
  await page.clock.setSystemTime(noon.getTime() + (day % 2 ? 0 : 86_400_000));
  await onboard(page);
  await expect(page.getByRole('region', { name: 'Dica do dia' })).toBeVisible();
  await importBackup(page, backup.file);
  await page.getByRole('link', { name: 'Início' }).click();

  const daily = page.getByRole('region', { name: 'Troca do dia' });
  await expect(daily).toContainText('Refrigerante · 3 vezes');
  await daily.getByRole('link', { name: 'Ver as trocas' }).click();
  const card = page.getByRole('region', { name: 'Trocas que ajudam' });
  await expect(card).toBeInViewport();
  await expect(card.getByRole('listitem').first()).toContainText(
    /Refrigerante.*\+\d+ pontos.*Água/,
  );
  const [from, to] = (await card.locator('strong').allTextContents()).slice(-2).map(Number);
  expect(to).toBeGreaterThan(from!);
  // A nota de partida é a do termômetro.
  await expect(page.getByRole('img', { name: /Termômetro/ })).toHaveAttribute(
    'aria-label',
    new RegExp(`\\b${from}\\b`),
  );
});
