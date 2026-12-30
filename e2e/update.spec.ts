import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';

const DIST = join(import.meta.dirname, '..', 'dist');
const TYPES: Record<string, string> = {
  '.css': 'text/css',
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
};

let server: Server;
let url: string;
/** Versão no ar: trocar o número equivale a publicar outra versão do app. */
let published = 1;

/** O build de verdade, com o número da versão no index.html e no service worker. */
function read(file: string) {
  const content = readFileSync(join(DIST, file));
  if (file === 'index.html') {
    return content.toString().replace('<html', `<html data-version="${published}"`);
  }
  if (file === 'sw.js') {
    return content.toString().replace(/(url:"index\.html",revision:")/, `$1v${published}-`);
  }
  return content;
}

test.beforeEach(async () => {
  published = 1;
  server = createServer((request, response) => {
    const file = new URL(request.url ?? '/', 'http://localhost').pathname.slice(1) || 'index.html';
    try {
      const content = read(file);
      response.setHeader('Content-Type', TYPES[extname(file)] ?? 'application/octet-stream');
      response.end(content);
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  url = `http://localhost:${(server.address() as AddressInfo).port}/`;
});

test.afterEach(() => {
  server.closeAllConnections();
  server.close();
});

const version = (page: Page) => page.locator('html').getAttribute('data-version');
const updateButton = (page: Page) => page.getByRole('button', { name: 'Atualizar' });

test('atualizar vai direto para a versão mais nova, sem repetir o aviso', async ({ page }) => {
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload();
  expect(await version(page)).toBe('1');

  published = 2;
  await page.reload();
  await expect(updateButton(page)).toBeVisible();
  // Outra versão sai enquanto a 2 espera no aparelho.
  published = 3;
  await updateButton(page).click();
  await expect(page.locator('html')).toHaveAttribute('data-version', '3');
  // Tempo para o navegador procurar outra versão depois de recarregar.
  await page.waitForTimeout(3000);
  await expect(updateButton(page)).toHaveCount(0);
});

test('sem internet, atualiza para a versão que já está no aparelho', async ({ page }) => {
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload();
  published = 2;
  await page.reload();
  await expect(updateButton(page)).toBeVisible();
  server.closeAllConnections();
  server.close();
  await updateButton(page).click();
  await expect(page.locator('html')).toHaveAttribute('data-version', '2');
});

test('atualiza também numa página aberta antes do service worker', async ({ page }) => {
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  published = 2;
  await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    await registration.update();
  });
  await updateButton(page).click();
  await expect(page.locator('html')).toHaveAttribute('data-version', '2');
});
