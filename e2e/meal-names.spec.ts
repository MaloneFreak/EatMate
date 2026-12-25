import { expect, test, type Locator } from '@playwright/test';
import { LANGUAGES } from '../src/domain/language';
import { onboard } from './helpers';

/** Palavras partidas no meio entre duas linhas. Dividir no hífen, mesmo o opcional, pode. */
async function brokenWords(labels: Locator): Promise<string[]> {
  return labels.evaluateAll((elements) =>
    elements.flatMap((element) => {
      const text = [...element.childNodes].find((node) => node.nodeType === Node.TEXT_NODE)!;
      const range = document.createRange();
      return [...text.textContent!.matchAll(/[\p{L}\p{M}]+/gu)].flatMap((word) => {
        const lines = new Set(
          [...word[0]].map((_, i) => {
            range.setStart(text, word.index + i);
            range.setEnd(text, word.index + i + 1);
            // Depois de um hífen opcional, a letra também ocupa o lugar do hífen na linha de cima.
            return Math.round([...range.getClientRects()].at(-1)!.top);
          }),
        );
        return lines.size > 1 ? [word[0]] : [];
      });
    }),
  );
}

test('os nomes das refeições não quebram no meio da palavra em celulares pequenos', async ({
  page,
}) => {
  await onboard(page);
  for (const language of LANGUAGES) {
    await page.evaluate((l) => localStorage.setItem('eatmate:lang', l), language);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('./#/');
    await page.reload();
    const today = page.locator('.today-slot-label');
    await expect(today).toHaveCount(6);
    await page.evaluate(() => document.fonts.ready);
    expect(await brokenWords(today), `início em ${language}`).toEqual([]);

    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('./#/registrar');
    const types = page.locator('.meal-type-option');
    await expect(types).toHaveCount(6);
    expect(await brokenWords(types), `registro em ${language}`).toEqual([]);
  }
});
