import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** El primer símbolo musical de la hoja, y el primer número de la tablatura. */
const symbolFont = (page: Page) =>
  page
    .locator('.at-surface .at text')
    .first()
    .evaluate((el) => getComputedStyle(el).fontFamily);
const sheetHeight = (page: Page) =>
  page.locator('.at-surface').evaluate((el) => el.getBoundingClientRect().height);
const digits = (page: Page) =>
  page
    .locator('.at-surface text')
    .filter({ hasText: /^\d$/ })
    .evaluateAll((all) => [...new Set(all.map((el) => getComputedStyle(el).fontFamily))].join());

async function openExercise(page: Page) {
  await page.goto('/');
  await button(page, 'Probar con un ejercicio').click();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

async function openSheetSettings(page: Page) {
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Hoja' }).click();
}

test('the sheet changes its look while it plays, and it is remembered', async ({ page }) => {
  await openExercise(page);
  await expect.poll(() => symbolFont(page)).toContain('Sheet Bravura');
  await button(page, 'Reproducir').click();
  await openSheetSettings(page);

  await page.getByRole('radio', { name: 'Petaluma' }).check();
  await expect.poll(() => symbolFont(page)).toContain('Sheet Petaluma');
  expect(await page.evaluate(() => document.fonts.check('16px "Sheet Petaluma"'))).toBe(true);
  await page.getByRole('radio', { name: 'A mano' }).check();
  await expect.poll(() => digits(page)).toContain('Sheet Hand');
  await expect(button(page, 'Pausar')).toBeVisible();

  await page.reload();
  await button(page, 'Probar con un ejercicio').click();
  await expect.poll(() => symbolFont(page)).toContain('Sheet Petaluma');
  await expect.poll(() => digits(page)).toContain('Sheet Hand');

  await openSheetSettings(page);
  await page.getByRole('radio', { name: 'Bravura' }).check();
  await expect.poll(() => symbolFont(page)).toContain('Sheet Bravura');
});

test('rhythm and spacing change how the bars are laid out', async ({ page }) => {
  await openExercise(page);
  await openSheetSettings(page);
  const beamed = await sheetHeight(page);
  await page.getByRole('radio', { name: 'Oculto' }).check();
  await expect.poll(() => sheetHeight(page)).toBeLessThan(beamed);
  const plain = await sheetHeight(page);
  await page.getByRole('radio', { name: 'Separadas' }).check();
  await expect.poll(() => sheetHeight(page)).toBeGreaterThan(plain);
});

test.describe('with no font', () => {
  // En Firefox lo que pide el service worker no pasa por `route`.
  test.use({ serviceWorkers: 'block' });
  test('without the font the sheet stays as it was and says so', async ({ page, context }) => {
    await context.route('**/fonts/Leland.woff2', (route) => route.abort());
    await openExercise(page);
    await openSheetSettings(page);
    await page.getByRole('radio', { name: 'Leland' }).check();
    await expect(page.getByText('No se pudo cargar el estilo de la hoja.')).toBeVisible();
    expect(await symbolFont(page)).toContain('Sheet Bravura');
  });
});

test('prints with the chosen look', async ({ page }) => {
  await page.addInitScript(() => {
    const open = window.open;
    window.open = (...args) => {
      const paper = open.apply(window, args);
      if (paper)
        paper.print = () => {
          paper.document.body.dataset.printed = 'yes';
        };
      return paper;
    };
    localStorage.setItem(
      'gp-reader:preferences',
      JSON.stringify({ musicFont: 'musejazz', tabDigits: 'hand' }),
    );
  });
  await openExercise(page);
  const popup = page.waitForEvent('popup');
  await page.keyboard.press('Control+p');
  const paper = await popup;
  await expect(paper.locator('body')).toHaveAttribute('data-printed', 'yes', { timeout: 10_000 });
  expect(await symbolFont(paper)).toContain('Sheet MuseJazz');
  expect(await digits(paper)).toContain('Sheet Hand');
  const loaded = await paper.evaluate(() =>
    [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family),
  );
  expect(loaded.join()).toContain('Sheet MuseJazz');
  expect(loaded.join()).toContain('Sheet Hand');
});
