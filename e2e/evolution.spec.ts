import { expect, test } from '@playwright/test';
import { importBackup, onboard, todayInTimeZone, writeDemoBackup } from './helpers';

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

test('de manhã, termômetro, relatório, trocas, gráfico e relatório salvo têm a mesma nota', async ({
  page,
}) => {
  // 8h30 de hoje em São Paulo; o backup vai até ontem.
  await page.clock.install({ time: new Date(`${todayInTimeZone()}T11:30:00Z`) });
  const backup = await writeDemoBackup(2);
  await onboard(page);
  await importBackup(page, backup.file);
  await page.getByRole('link', { name: 'Início' }).click();
  const thermometer = page.getByRole('img', { name: /Termômetro/ });
  const read = async () =>
    Number(/\d+/.exec((await thermometer.getAttribute('aria-label')) ?? '')?.[0]);
  const before = await read();

  await page.getByRole('link', { name: 'Registrar refeição' }).first().click();
  const input = page.getByRole('combobox', { name: 'O que você comeu?' });
  await input.fill('café com leite, pão integral, mamão');
  await input.press('Enter');
  await page.getByRole('button', { name: 'Salvar refeição' }).click();
  await expect(page.getByRole('region', { name: 'Hoje' })).toContainText('Nota até agora');
  const score = await read();
  // O dia que saiu dos 7 pode mexer um pouco; o almoço e o jantar de hoje, não.
  expect(score).toBeGreaterThanOrEqual(before - 1);

  await page.getByRole('link', { name: 'Ver relatório completo' }).click();
  await expect(page.locator('.hero-number')).toHaveText(`${score}`);
  const swaps = page.getByRole('region', { name: 'Trocas que ajudam' });
  await expect(swaps).toContainText(`a nota iria de ${score} para`);
  await page.getByRole('button', { name: 'Salvar no histórico' }).click();
  await expect(page.getByRole('button', { name: 'Salvo no histórico' })).toBeVisible();

  await page.getByRole('link', { name: 'Relatórios' }).click();
  await expect(page.getByRole('region', { name: 'Evolução da nota' })).toContainText(
    `${score}/100`,
  );
  await page
    .getByRole('link', { name: /Relatório personalizado/ })
    .first()
    .click();
  await expect(page.locator('.hero-number')).toHaveText(`${score}`);
});
