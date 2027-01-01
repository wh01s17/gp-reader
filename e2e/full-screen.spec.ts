import { expect, type Page, test } from '@playwright/test';

/** Playwright no emula un teléfono en Firefox: ahí quedan el tamaño y el toque. */
const onChromium = process.env.BROWSER !== 'firefox';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const speed = (page: Page) => page.getByLabel('Velocidad en porcentaje');
const tick = (page: Page) => page.getByTestId('time').getAttribute('data-tick').then(Number);
const isFull = (page: Page) => page.evaluate(() => Boolean(document.fullscreenElement));
/** Todo lo que se ve en la interfaz, para comparar antes y después. */
const controls = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('button, input, header, nav, [role=img]')]
      .filter((el) => el.checkVisibility())
      .map((el) => el.getAttribute('aria-label') ?? el.textContent?.trim() ?? el.tagName)
      .filter((name) => !/pantalla completa/i.test(name)),
  );
const height = async (page: Page) => (await page.locator('.viewport').boundingBox())?.height ?? 0;

async function practice(page: Page) {
  await page.goto('/');
  await button(page, 'Probar con un ejercicio').click();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

test('practising in full screen hides nothing and never interrupts the loop', async ({ page }) => {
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

  const all = await controls(page);
  await button(page, 'Pantalla completa').click();
  await expect.poll(() => isFull(page)).toBe(true);
  await expect(button(page, 'Salir de pantalla completa')).toBeVisible();
  await expect(page.getByRole('banner')).toBeVisible();
  await expect(button(page, 'Metrónomo')).toBeVisible();
  expect(await controls(page)).toEqual(all);
  await button(page, 'Bajar velocidad 5 %').click();
  await expect(speed(page)).toHaveValue('95');

  await button(page, 'Salir de pantalla completa').click();
  await expect.poll(() => isFull(page)).toBe(false);
  await expect(button(page, 'Pantalla completa')).toBeVisible();
  await expect.poll(() => height(page)).toBe(before);
  const now = await tick(page);
  await expect.poll(() => tick(page)).not.toBe(now);
  expect(await page.evaluate(() => (window as unknown as { seen: string[] }).seen)).toEqual([]);
});

test('the song tabs stay in full screen', async ({ page }) => {
  await practice(page);
  await button(page, 'Opciones de la selección').click();
  await page.getByRole('menuitem', { name: /pestaña/ }).click();
  await expect(page.getByRole('button', { name: /^Cerrar: / })).toHaveCount(2);
  await page.keyboard.press('Shift+F');
  await expect.poll(() => isFull(page)).toBe(true);
  await expect(page.getByRole('button', { name: /^Cerrar: / })).toHaveCount(2);
  await expect(page.getByRole('button', { name: /^Cerrar: / }).first()).toBeVisible();
  await page.evaluate(() => document.exitFullscreen());
  await expect(button(page, 'Pantalla completa')).toBeVisible();
});

test('without permission nothing changes, and without support there is no button', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new TypeError('denied'));
  });
  await practice(page);
  await button(page, 'Pantalla completa').click();
  await expect(button(page, 'Pantalla completa')).toBeVisible();
  await expect(page.getByRole('banner')).toBeVisible();

  await page.addInitScript(() => {
    Object.defineProperty(document, 'fullscreenEnabled', { value: false });
  });
  await practice(page);
  await expect(button(page, 'Mapa de la canción')).toBeVisible();
  await expect(button(page, 'Pantalla completa')).toBeHidden();
});

test.describe('on a phone', () => {
  test.use({ isMobile: onChromium, hasTouch: true });
  for (const [width, tall] of [
    [360, 640],
    [568, 320],
  ] as const)
    test(`everything stays in ${width} × ${tall}`, async ({ page }) => {
      test.skip(!onChromium, 'Sin emular el teléfono, Firefox llena el monitor.');
      await page.setViewportSize({ width, height: tall });
      await practice(page);
      const all = await controls(page);
      await button(page, 'Pantalla completa').tap();
      await expect(button(page, 'Salir de pantalla completa')).toBeVisible();
      expect(await controls(page)).toEqual(all);
      await page.getByRole('button', { name: /^Pistas y sonido/ }).tap();
      await expect(button(page, 'Metrónomo')).toBeVisible();
    });
});
