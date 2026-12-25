import { expect, test, type Page } from '@playwright/test';
import { onboard, snap } from './helpers';

async function log(page: Page, text: string) {
  await page.getByRole('link', { name: 'Registrar refeição' }).first().click();
  const input = page.getByRole('combobox', { name: 'O que você comeu?' });
  await input.fill(text);
  await input.press('Enter');
  await page.getByRole('button', { name: 'Salvar refeição' }).click();
  await page.getByRole('heading', { name: 'Olá, Pedro!' }).waitFor();
}

test('repetir uma refeição: na tela inicial, no formulário e pelo histórico', async ({ page }) => {
  // 8h em São Paulo.
  await page.clock.install({ time: new Date('2026-10-01T11:00:00Z') });
  await onboard(page);
  const card = page.getByRole('region', { name: 'Café da manhã: o mesmo de novo?' });
  await expect(card).toHaveCount(0);
  await log(page, 'café com leite, 2 fatias de pão francês com manteiga');
  await expect(card).toHaveCount(0);

  // No dia seguinte, um toque registra o mesmo café da manhã, e dá para desfazer.
  await page.clock.setSystemTime(new Date('2026-10-02T11:00:00Z'));
  await page.reload();
  await expect(card).toContainText('Ontem · Café com leite, Pão francês (2 fatias), Manteiga');
  await snap(page, '06-repetir-inicio');
  await card.getByRole('button', { name: 'Repetir' }).click();
  await expect(page.getByText('Café da manhã registrado!')).toBeVisible();
  await expect(card).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Café da manhã.*Café com leite/ })).toBeVisible();
  await snap(page, '06-repetir-feito');
  await page.getByRole('button', { name: 'Desfazer' }).click();
  await expect(page.getByText('Registro desfeito.')).toBeVisible();
  await expect(card).toBeVisible();

  // "Mudar algo" abre o formulário já preenchido.
  await card.getByRole('link', { name: 'Mudar algo' }).click();
  await expect(page.getByLabel('Quantidade de Pão francês')).toHaveValue('2 fatias');
  await page.getByRole('button', { name: 'Remover Manteiga' }).click();
  await page.getByRole('button', { name: 'Salvar refeição' }).click();
  // Espera a volta à tela inicial: recarregar no meio dela cancela uma das duas navegações.
  await page.getByRole('heading', { name: 'Olá, Pedro!' }).waitFor();
  await expect(card).toHaveCount(0);

  // No formulário de outro dia, as duas versões aparecem para escolher.
  await page.clock.setSystemTime(new Date('2026-10-03T11:00:00Z'));
  await page.reload();
  await page.getByRole('link', { name: 'Registrar refeição' }).first().click();
  await expect(page.getByText('Repetir uma refeição:')).toBeVisible();
  await snap(page, '06-repetir-formulario');
  await page.getByRole('button', { name: /1 de outubro.*Manteiga/ }).click();
  const items = page.getByRole('list', { name: 'Itens da refeição' });
  await expect(items.getByRole('listitem')).toHaveCount(3);
  await expect(page.getByText('Repetir uma refeição:')).toHaveCount(0);
  await page.getByRole('button', { name: 'Voltar' }).click();

  // Pelo histórico, qualquer refeição pode ser repetida hoje.
  await page.getByRole('link', { name: 'Histórico' }).click();
  await page.getByRole('link', { name: /Ontem/ }).click();
  await snap(page, '06-repetir-dia');
  await page.getByRole('link', { name: 'Repetir hoje: Café da manhã' }).click();
  await expect(items.getByRole('listitem')).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Hoje' })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Salvar refeição' }).click();
  await expect(page.getByText('Café da manhã registrado!')).toBeVisible();
});

test('com o app aberto, a sugestão acompanha o dia e a hora', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-10-01T11:00:00Z') });
  await onboard(page);
  await log(page, 'café com leite');
  await page.clock.fastForward('04:30:00');
  await log(page, 'arroz e feijão');

  // 8h do dia seguinte, sem recarregar a página.
  await page.clock.fastForward('19:30:00');
  await expect(page.getByText('Sexta-feira, 2 de outubro')).toBeVisible();
  const breakfast = page.getByRole('region', { name: 'Café da manhã: o mesmo de novo?' });
  const lunch = page.getByRole('region', { name: 'Almoço: o mesmo de novo?' });
  await breakfast.getByRole('button', { name: 'Repetir' }).click();
  await expect(breakfast).toHaveCount(0);

  // Na hora do almoço, o cartão volta com o almoço.
  await expect(lunch).toHaveCount(0);
  await page.clock.fastForward('04:30:00');
  await expect(lunch).toContainText('Ontem · Arroz, Feijão');

  // O café da manhã ficou no dia certo.
  await page.getByRole('link', { name: 'Ver dia' }).click();
  await expect(page.getByRole('heading', { name: 'Hoje' })).toBeVisible();
  await expect(page.getByText('Sexta-feira, 2 de outubro')).toBeVisible();
  await expect(page.getByText('Café com leite')).toBeVisible();
});
