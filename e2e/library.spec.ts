import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';

const exercise = readFileSync('public/ejercicio.alphatex', 'utf8');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const recent = (page: Page) => page.getByRole('list', { name: 'Canciones recientes' });

async function openFile(page: Page, title: string) {
  await page.getByTestId('file').setInputFiles({
    name: `${title}.alphatex`,
    mimeType: 'text/plain',
    buffer: Buffer.from(exercise.replace('Ejercicio en Mi menor', title)),
  });
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

test('songs stay in the library with their speed, and open again without the file', async ({
  page,
}) => {
  await page.goto('/');
  await openFile(page, 'Primera');
  await page.keyboard.press('-');
  await page.keyboard.press('-');
  await openFile(page, 'Segunda');

  await page.reload();
  await expect(recent(page).getByRole('listitem')).toHaveCount(2);
  await expect(recent(page).getByRole('listitem').first()).toContainText('Segunda');
  await recent(page)
    .getByRole('button', { name: /^Primera\s+90 %/ })
    .click();
  await expect(page.getByRole('heading', { name: 'Primera' })).toBeVisible();
  await expect(page.getByLabel('Velocidad en porcentaje')).toHaveValue('90');

  await page.keyboard.press('o');
  await expect(recent(page).getByRole('listitem').first()).toContainText('Primera');
  await recent(page)
    .getByRole('button', { name: /^Segunda/ })
    .click();
  await expect(page.getByRole('heading', { name: 'Segunda' })).toBeVisible();
  await expect(recent(page)).toBeHidden();
});

test('a removed song can be brought back with its settings', async ({ page }) => {
  await page.goto('/');
  await openFile(page, 'Primera');
  await page.keyboard.press('-');
  await page.reload();
  await button(page, 'Quitar: Primera').click();
  await expect(recent(page).getByRole('listitem')).toHaveCount(0);
  await button(page, 'Deshacer').click();
  await expect(recent(page).getByRole('button', { name: /^Primera\s+95 %/ })).toBeVisible();

  await button(page, 'Quitar: Primera').click();
  await expect(page.getByRole('status')).toContainText('Quitaste Primera');
  await page.reload();
  await expect(button(page, 'Elegir archivo')).toBeVisible();
  await expect(page.getByText('Primera')).toHaveCount(0);
});

test('a song removed while open leaves no settings behind', async ({ page }) => {
  const speed = page.getByLabel('Velocidad en porcentaje');
  await page.goto('/');
  await openFile(page, 'Primera');
  await page.keyboard.press('-');
  const remove = async () => {
    await page.keyboard.press('o');
    await button(page, 'Quitar: Primera').click();
  };
  await remove();
  await page.keyboard.press('Escape');
  await page.keyboard.press('-');
  await expect(speed).toHaveValue('90');
  await page.reload();
  await openFile(page, 'Primera');
  await expect(speed).toHaveValue('100');

  // Al deshacer se vuelve a recordar.
  await remove();
  await button(page, 'Deshacer').click();
  await expect(button(page, 'Quitar: Primera')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('-');
  await page.reload();
  await expect(recent(page).getByRole('button', { name: /^Primera\s+95 %/ })).toBeVisible();
});

test('the exercise is not saved as one of your songs', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Probar con un ejercicio').click();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  await page.reload();
  await expect(button(page, 'Elegir archivo')).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(0);
});

test('after the first visit it opens and plays with no network', async ({ page, context }) => {
  await page.goto('/');
  await openFile(page, 'Primera');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await page.reload();
  await recent(page)
    .getByRole('button', { name: /^Primera/ })
    .click();
  await button(page, 'Reproducir').click({ timeout: 15_000 });
  const tick = () => page.getByTestId('time').getAttribute('data-tick').then(Number);
  await expect.poll(tick, { timeout: 10_000 }).toBeGreaterThan(960);
  // La fuente musical también sale de lo guardado.
  expect(await page.evaluate(() => document.fonts.check('34px alphaTab'))).toBe(true);
});

test('home shows the last six songs, and all of them on demand', async ({ page }) => {
  await page.goto('/');
  for (let i = 1; i <= 8; i++) {
    const buffer = Buffer.from(`\\title "Tema ${i}" . 5.3 7.3 8.3 5.3 | ${i}.3 r r r`);
    await page
      .getByTestId('file')
      .setInputFiles({ name: `${i}.alphatex`, mimeType: 'text/plain', buffer });
    await expect(page.getByRole('heading', { name: `Tema ${i}`, exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Reproducir', exact: true })).toBeEnabled({
      timeout: 15_000,
    });
  }
  await page.reload();
  const items = recent(page).getByRole('listitem');
  await expect(items).toHaveCount(6);
  await expect(items.first()).toContainText('Tema 8');
  await page.getByRole('button', { name: 'Ver todas (8)' }).click();
  await expect(items).toHaveCount(8);
  await page.getByRole('button', { name: 'Ver menos' }).click();
  await expect(items).toHaveCount(6);
});
