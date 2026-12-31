import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const speed = (page: Page) => page.getByLabel('Velocidad en porcentaje');
const tick = (page: Page) => page.getByTestId('time').getAttribute('data-tick').then(Number);
const isFull = (page: Page) => page.evaluate(() => Boolean(document.fullscreenElement));
const height = async (page: Page) => (await page.locator('.viewport').boundingBox())?.height ?? 0;

async function practice(page: Page) {
  await page.goto('/');
  await button(page, 'Probar con un ejercicio').click();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

test('practising in full screen never interrupts the loop and gives everything back', async ({
  page,
}) => {
  await practice(page);
  await button(page, 'Bucle').click();
  await page.keyboard.press('k');
  const before = await height(page);
  await page.keyboard.press('Space');
  await expect(button(page, 'Pausar')).toBeVisible();
  // Un corte pondría el botón en «Reproducir», aunque fuera un instante.
  await page.evaluate(() => {
    const seen: string[] = [];
    Object.assign(window, { seen });
    new MutationObserver(() => {
      if (document.querySelector('[aria-label=Reproducir]')) seen.push('pausa');
    }).observe(document.body, { subtree: true, attributes: true, childList: true });
  });

  await button(page, 'Pantalla completa').click();
  await expect.poll(() => isFull(page)).toBe(true);
  await expect(page.getByRole('banner')).toBeHidden();
  await expect(button(page, 'Metrónomo')).toBeHidden();
  await expect(page.locator('[data-practice-neck]')).toBeVisible();
  await expect(page.getByRole('img', { name: /^Teclado/ })).toBeVisible();
  expect(await height(page)).toBeGreaterThan(before);
  await button(page, 'Bajar velocidad 5 %').click();
  await expect(speed(page)).toHaveValue('95');
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'true');

  await button(page, 'Salir de pantalla completa').click();
  await expect.poll(() => isFull(page)).toBe(false);
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(button(page, 'Metrónomo')).toBeVisible();
  await expect.poll(() => height(page)).toBe(before);
  const now = await tick(page);
  await expect.poll(() => tick(page)).not.toBe(now);
  expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual([]);
});

test('without permission it uses the window, and Escape leaves', async ({ page }) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new TypeError('denied'));
  });
  await practice(page);
  await page.keyboard.press('Shift+F');
  await expect(page.getByRole('banner')).toBeHidden();
  await expect(button(page, 'Salir de pantalla completa')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('banner')).toBeVisible();

  // Abrir vive en la cabecera: la tecla la trae de vuelta.
  await page.keyboard.press('Shift+F');
  await expect(page.getByRole('banner')).toBeHidden();
  await page.keyboard.press('o');
  await expect(button(page, 'Elegir archivo')).toBeVisible();
});

test('leaving through the browser also gives the panels back', async ({ page }) => {
  await practice(page);
  await page.keyboard.press('Shift+F');
  await expect.poll(() => isFull(page)).toBe(true);
  await page.evaluate(() => document.exitFullscreen());
  await expect(page.getByRole('banner')).toBeVisible();
});

test.describe('on a phone', () => {
  test.use({ isMobile: true, hasTouch: true });
  for (const [width, height_] of [
    [360, 640],
    [568, 320],
  ] as const)
    test(`the sheet grows and the controls stay in ${width} × ${height_}`, async ({ page }) => {
      await page.setViewportSize({ width, height: height_ });
      await practice(page);
      const before = await height(page);
      await page.getByRole('button', { name: /^Pistas y sonido/ }).tap();
      await expect(button(page, 'Metrónomo')).toBeVisible();
      await button(page, 'Pantalla completa').tap();
      await expect(page.getByRole('banner')).toBeHidden();
      await expect(page.locator('.at-surface svg').first()).toBeVisible();
      expect(await height(page)).toBeGreaterThan(before + 30);
      for (const name of ['Reproducir', 'Subir velocidad 5 %', 'Bucle'])
        await expect(button(page, name)).toBeInViewport({ ratio: 1 });
      await button(page, 'Salir de pantalla completa').tap();
      await expect(page.getByRole('banner')).toBeVisible();
    });
});
