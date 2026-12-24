import { expect, test } from '@playwright/test';
import { importBackup, onboard, writeDemoBackup } from './helpers';

test('a evolução da nota acompanha o termômetro e mostra outros dias e períodos', async ({
  page,
}) => {
  const backup = await writeDemoBackup(6);
  await onboard(page);
  await importBackup(page, backup.file);
  await page.getByRole('link', { name: 'Início' }).click();
  const thermometer = page.getByRole('img', { name: /Termômetro/ });
  const label = (await thermometer.getAttribute('aria-label')) ?? '';
  const score = /\d+/.exec(label)?.[0];

  await page.getByRole('link', { name: 'Relatórios' }).click();
  const card = page.getByRole('region', { name: 'Evolução da nota' });
  await expect(card).toContainText(`${score}/100`);
  const chart = card.getByRole('slider', { name: 'Evolução da nota: escolha um dia' });
  // 6 semanas: do fim da primeira até ontem.
  await expect(chart).toHaveAttribute('aria-valuemax', '35');
  await expect(chart).toHaveAttribute('aria-valuenow', '35');

  // Pelo teclado e com o toque.
  const latest = await chart.getAttribute('aria-valuetext');
  await chart.press('ArrowLeft');
  await expect(chart).toHaveAttribute('aria-valuenow', '34');
  await expect(chart).not.toHaveAttribute('aria-valuetext', latest!);
  await chart.press('Home');
  await expect(chart).toHaveAttribute('aria-valuenow', '0');
  await expect(card.getByText(/desde|Igual a/)).toHaveCount(0);
  const box = (await chart.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await expect(chart).toHaveAttribute('aria-valuenow', /^1[78]$/);

  await expect(card.getByText(/desde|Igual a/)).toBeVisible();

  await card.getByRole('button', { name: '1 mês' }).click();
  await expect(chart).toHaveAttribute('aria-valuemax', '29');
  await expect(chart).toHaveAttribute('aria-valuenow', '29');
});
