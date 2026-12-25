import { expect, test } from '@playwright/test';
import { onboard, snap } from './helpers';

test('favoritos: marcar com a estrela, adicionar com um toque e tirar da lista', async ({
  page,
}) => {
  await onboard(page);
  const input = page.getByRole('combobox', { name: 'O que você comeu?' });
  const items = page.getByRole('list', { name: 'Itens da refeição' }).getByRole('listitem');
  const favorites = page.getByRole('group', { name: 'Seus favoritos' });
  const newMeal = async (type: string) => {
    await page.getByRole('link', { name: 'Registrar refeição' }).first().click();
    await page.getByRole('button', { name: type, exact: true }).click();
  };
  const save = async () => {
    await page.getByRole('button', { name: 'Salvar refeição' }).click();
    await page.getByRole('heading', { name: 'Olá, Pedro!' }).waitFor();
  };

  // A estrela fica em cada item da refeição.
  await newMeal('Café da manhã');
  await expect(favorites).toHaveCount(0);
  await input.fill('1 xícara de café com leite, 2 fatias de pão integral e banana');
  await input.press('Enter');
  const star = page.getByRole('button', { name: 'Favorito: Café com leite' });
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText('Café com leite está nos favoritos.')).toBeVisible();
  await page.getByRole('button', { name: 'Favorito: Banana' }).click();
  await expect(page.getByText('Banana está nos favoritos.')).toHaveCount(0);
  // O que já está na refeição não vira botão agora: empurraria a lista debaixo do dedo.
  await expect(favorites).toHaveCount(0);
  await save();

  // Em outra refeição, um toque adiciona com a quantidade da última vez, e outro tira.
  await newMeal('Almoço');
  await input.fill('arroz');
  await input.press('Enter');
  await page.getByRole('button', { name: 'Favorito: Arroz' }).click();
  const latte = favorites.getByRole('button', { name: 'Café com leite (1 xícara)' });
  await latte.click();
  await expect(items).toHaveCount(2);
  await expect(page.getByLabel('Quantidade de Café com leite')).toHaveValue('1 xícara');
  await expect(latte).toHaveAttribute('aria-pressed', 'true');
  await snap(page, '08-favoritos');
  await latte.click();
  await expect(items).toHaveCount(1);
  await save();

  // Depois de reabrir o app, os favoritos do almoço vêm primeiro no almoço.
  await page.reload();
  await newMeal('Almoço');
  await expect(favorites.getByRole('button')).toHaveText([
    'Arroz',
    'Café com leite (1 xícara)',
    'Banana',
  ]);
  await page.getByRole('button', { name: 'Café da manhã', exact: true }).click();
  await expect(favorites.getByRole('button').last()).toHaveText('Arroz');

  // Na lista, a estrela tira o favorito; um segundo toque desfaz.
  await page.getByRole('button', { name: 'Editar favoritos' }).click();
  const sheet = page.getByRole('dialog', { name: 'Seus favoritos' });
  await expect(sheet.getByRole('listitem')).toHaveCount(3);
  await snap(page, '08-favoritos-lista');
  const rice = sheet.getByRole('button', { name: 'Favorito: Arroz' });
  await rice.click();
  await expect(rice).toHaveAttribute('aria-pressed', 'false');
  await rice.click();
  await expect(rice).toHaveAttribute('aria-pressed', 'true');
  await sheet.getByRole('button', { name: 'Favorito: Banana' }).click();
  await sheet.getByRole('button', { name: 'Fechar' }).click();
  await expect(favorites.getByRole('button')).toHaveText(['Café com leite (1 xícara)', 'Arroz']);
});

test('muitos favoritos, com nomes longos, cabem em uma tela pequena', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await onboard(page);
  await page.getByRole('link', { name: /Ceia/ }).click();
  const input = page.getByRole('combobox', { name: 'O que você comeu?' });
  await input.fill(
    'bolo de chocolate com cobertura de brigadeiro, arroz, feijão, bife, alface, tomate, cenoura, batata, banana, maçã',
  );
  await input.press('Enter');
  const stars = page.getByRole('list', { name: 'Itens da refeição' }).getByRole('button', {
    name: /^Favorito: /,
  });
  for (const star of await stars.all()) {
    await star.click();
    await expect(star).toHaveAttribute('aria-pressed', 'true');
  }
  const total = await stars.count();
  await page.getByRole('button', { name: 'Salvar refeição' }).click();
  await page.getByRole('heading', { name: 'Olá, Pedro!' }).waitFor();

  await page.getByRole('link', { name: /Almoço/ }).click();
  const chips = page.locator('.favorite-chip');
  await expect(chips).toHaveCount(8);
  await page.getByRole('button', { name: `Ver todos (${total})` }).click();
  await expect(chips).toHaveCount(total);
  await chips.first().click();
  await expect(page.getByLabel(/^Quantidade de /)).toHaveCount(1);
  await snap(page, '08-favoritos-320');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
