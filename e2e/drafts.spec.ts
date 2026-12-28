import { expect, test, type Page } from '@playwright/test';
import { onboard } from './helpers';

const foodInput = (page: Page) => page.getByRole('combobox', { name: 'O que você comeu?' });
const quantityOf = (page: Page, food: string) => page.getByLabel(`Quantidade de ${food}`);
const draftTitle = (page: Page) => page.getByText('Você tem um registro não salvo');
const openNew = (page: Page) =>
  page
    .getByRole('link', { name: /Registrar refeição/ })
    .first()
    .click();

async function write(page: Page, text: string) {
  await foodInput(page).fill(text);
  await foodInput(page).press('Enter');
}

async function saveLunch(page: Page) {
  await page.goto('./#/registrar?refeicao=almoco');
  await write(page, 'arroz e feijão');
  await page.getByRole('button', { name: 'Salvar refeição' }).click();
  await page.getByRole('heading', { name: 'Olá, Pedro!' }).waitFor();
}

test('sair sem salvar guarda o rascunho, e dá para continuar', async ({ page }) => {
  await onboard(page);
  await openNew(page);
  await page.getByRole('button', { name: 'Jantar' }).click();
  await write(page, '2 ovos e arroz');
  await foodInput(page).fill('salada');
  await page.getByRole('button', { name: 'Voltar' }).click();
  await expect(page.getByText(/Rascunho guardado/)).toBeVisible();

  // Resiste a fechar e abrir o app.
  await page.reload();
  await openNew(page);
  await expect(draftTitle(page)).toBeVisible();
  await expect(quantityOf(page, 'Arroz')).toHaveCount(0);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(draftTitle(page)).toHaveCount(0);
  await expect(quantityOf(page, 'Ovo')).toHaveValue('2');
  await expect(foodInput(page)).toHaveValue('salada');
  await expect(page.getByRole('button', { name: 'Jantar' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: 'Salvar refeição' }).click();
  await expect(page.getByText('Jantar registrado!')).toBeVisible();
  await page.getByRole('heading', { name: 'Olá, Pedro!' }).waitFor();
  await openNew(page);
  await expect(foodInput(page)).toBeVisible();
  await expect(draftTitle(page)).toHaveCount(0);
});

test('o rascunho pode ser descartado, e salvar outra refeição não o apaga', async ({ page }) => {
  await onboard(page);
  await openNew(page);
  await write(page, 'banana');
  await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('heading', { name: 'Olá, Pedro!' }).waitFor();
  await saveLunch(page);
  await openNew(page);
  await expect(draftTitle(page)).toBeVisible();
  await page.getByRole('button', { name: 'Descartar' }).click();
  await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('heading', { name: 'Olá, Pedro!' }).waitFor();
  await openNew(page);
  await expect(foodInput(page)).toBeVisible();
  await expect(draftTitle(page)).toHaveCount(0);
  // Abrir e fechar sem escrever nada não cria rascunho.
  expect(await page.evaluate(() => localStorage.getItem('eatmate:drafts'))).toBe('{}');
});

test('a edição de uma refeição também tem rascunho', async ({ page }) => {
  await onboard(page);
  await saveLunch(page);
  const edit = page.getByRole('link', { name: /Almoço/ });
  await edit.click();
  await quantityOf(page, 'Arroz').fill('3 colheres');
  await page.getByRole('button', { name: 'Voltar' }).click();
  await page.getByRole('heading', { name: 'Olá, Pedro!' }).waitFor();
  await openNew(page);
  await expect(foodInput(page)).toBeVisible();
  await expect(draftTitle(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Voltar' }).click();
  await edit.click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(quantityOf(page, 'Arroz')).toHaveValue('3 colheres');
  await page.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByText('Alterações salvas!')).toBeVisible();
  await page.getByRole('heading', { name: 'Olá, Pedro!' }).waitFor();
  await edit.click();
  await expect(quantityOf(page, 'Arroz')).toHaveValue('3 colheres');
  await expect(draftTitle(page)).toHaveCount(0);
});

test('excluir uma refeição ou um dia pode ser desfeito', async ({ page }) => {
  await onboard(page);
  await saveLunch(page);
  const confirm = page.getByRole('dialog').getByRole('button', { name: /Excluir/ });
  const undo = page.getByRole('button', { name: 'Desfazer' });

  // Na tela de edição
  await page.getByRole('link', { name: /Almoço/ }).click();
  await page.getByRole('button', { name: 'Excluir refeição' }).click();
  await confirm.click();
  await page.getByRole('heading', { name: 'Olá, Pedro!' }).waitFor();
  await undo.click();
  await expect(page.getByText('Refeição de volta.')).toBeVisible();
  await expect(page.getByRole('link', { name: /Almoço.*Arroz, Feijão/ })).toBeVisible();

  // No dia
  await page.getByRole('link', { name: /Ver dia/ }).click();
  await page.getByRole('button', { name: 'Excluir Almoço' }).click();
  await confirm.click();
  await expect(page.getByText('Nenhum registro neste dia')).toBeVisible();
  await undo.click();
  await expect(page.locator('.meal-card')).toHaveCount(1);

  // O dia inteiro
  await page.getByRole('button', { name: /Excluir todos|Excluir.*dia/ }).click();
  await confirm.click();
  await expect(page.getByText('Nenhum registro ainda')).toBeVisible();
  await undo.click();
  await expect(page.locator('.day-card')).toHaveCount(1);
  await page.reload();
  await expect(page.locator('.day-card')).toHaveCount(1);
});

test('o botão voltar do celular fecha só a janela aberta', async ({ page }) => {
  // O Playwright não aperta o botão do Android: pede para fechar pela mesma via do navegador.
  await page.addInitScript(() => {
    const Native = (window as unknown as { CloseWatcher: new () => { requestClose(): void } })
      .CloseWatcher;
    class Recorded extends Native {
      constructor() {
        super();
        Object.assign(window, { back: () => this.requestClose() });
      }
    }
    Object.assign(window, { CloseWatcher: Recorded });
  });
  await onboard(page);
  await page.getByRole('link', { name: 'Perfil' }).click();
  const open = page.getByRole('button', { name: /Apagar todos/ });
  for (const close of [
    () => page.evaluate(() => (window as unknown as { back: () => void }).back()),
    () => page.keyboard.press('Escape'),
  ]) {
    await open.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await close();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/#\/perfil$/);
  }
});
