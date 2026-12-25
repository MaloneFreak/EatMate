import { expect, test } from '@playwright/test';
import { importBackup, onboard, writeDemoBackup } from './helpers';

test('escolhe uma meta, acompanha na tela inicial, muda e remove', async ({ page }) => {
  // Os avisos ("Meta salva!") cobrem os botões por uns segundos: o relógio do teste adianta isso.
  await page.clock.install();
  const skipToast = () => page.clock.fastForward(4000);
  const backup = await writeDemoBackup(1);
  await onboard(page);
  const card = page.getByRole('region', { name: 'Meta da semana' });
  // Quem acabou de chegar ainda não vê o convite.
  await expect(card).toHaveCount(0);
  await importBackup(page, backup.file);
  await page.getByRole('link', { name: 'Início' }).click();

  await card.getByRole('button', { name: 'Escolher meta' }).click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('button', { name: /^Feijão/ })).toContainText(
    /\d de 7 dias registrados/,
  );
  await sheet.getByRole('button', { name: /^Feijão/ }).click();
  await sheet.getByRole('radio', { name: '2' }).click();
  await sheet.getByRole('button', { name: 'Salvar meta' }).click();
  await expect(sheet).toHaveCount(0);
  await skipToast();

  // A semana começa hoje, e o dia passa a contar assim que o feijão é registrado.
  await expect(card).toContainText('Feijão e outras leguminosas');
  await expect(card).toContainText('0 de 2 dias · Hoje ainda falta');
  await expect(card.getByRole('listitem')).toHaveCount(7);
  await page
    .getByRole('link', { name: /Registrar refeição/ })
    .first()
    .click();
  await page.getByRole('combobox', { name: 'O que você comeu?' }).fill('arroz e feijão');
  await page.getByRole('button', { name: 'Adicionar', exact: true }).click();
  await page.getByRole('button', { name: 'Salvar refeição' }).click();
  await expect(page.getByText(/registrado!/)).toBeVisible();
  await skipToast();
  await page.getByRole('link', { name: 'Início' }).click();
  await expect(card).toContainText('1 de 2 dias · Hoje já conta');

  // Mudar só o número de dias não recomeça a semana.
  await card.getByRole('button', { name: 'Mudar meta' }).click();
  await expect(sheet.getByRole('radio', { name: '2' })).toHaveAttribute('aria-checked', 'true');
  await sheet.getByRole('radio', { name: '1' }).click();
  await sheet.getByRole('button', { name: 'Salvar meta' }).click();
  await expect(sheet).toHaveCount(0);
  await skipToast();
  await expect(card).toContainText('Meta cumprida: 1 dia');

  // Pelo Perfil: outra meta e, depois, nenhuma.
  await page.getByRole('link', { name: 'Perfil' }).click();
  await expect(card).toContainText('Feijão e outras leguminosas, em 1 dia da semana');
  await card.getByRole('button', { name: 'Mudar meta' }).click();
  await sheet.getByRole('button', { name: 'Escolher outra meta' }).click();
  await sheet.getByRole('button', { name: /^Frutas e verduras/ }).click();
  await sheet
    .getByRole('radiogroup', { name: 'Quantas porções por dia?' })
    .getByRole('radio', { name: '4' })
    .click();
  await sheet.getByRole('button', { name: 'Salvar meta' }).click();
  await expect(sheet).toHaveCount(0);
  await skipToast();
  await expect(card).toContainText('4 porções de frutas e verduras por dia');
  await card.getByRole('button', { name: 'Mudar meta' }).click();
  await sheet.getByRole('button', { name: 'Remover meta' }).click();
  await expect(sheet).toHaveCount(0);
  await skipToast();
  await expect(card).toContainText('Você ainda não escolheu uma meta.');
  await page.getByRole('link', { name: 'Início' }).click();
  await expect(page.getByRole('heading', { name: 'Hoje' })).toBeVisible();
  await expect(card).toHaveCount(0);
});

test('o convite da meta some com "Agora não" e a escolha continua no Perfil', async ({ page }) => {
  const backup = await writeDemoBackup(1);
  await onboard(page);
  await importBackup(page, backup.file);
  await page.getByRole('link', { name: 'Início' }).click();
  const card = page.getByRole('region', { name: 'Meta da semana' });
  await card.getByRole('button', { name: 'Agora não' }).click();
  await expect(page.getByText('Quando quiser, escolha uma meta em Perfil.')).toBeVisible();
  await expect(card).toHaveCount(0);
  await page.getByRole('link', { name: 'Perfil' }).click();
  await expect(card.getByRole('button', { name: 'Escolher meta' })).toBeVisible();
});
