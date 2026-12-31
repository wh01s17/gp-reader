import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const width = async (page: Page, name: string) =>
  (await button(page, name).boundingBox())?.width ?? 0;
const sheet = async (page: Page) => (await page.locator('.at-surface').boundingBox())?.height ?? 0;

async function open(page: Page, uiSize = 1) {
  await page.addInitScript((size) => {
    if (!localStorage.getItem('gp-reader:preferences'))
      localStorage.setItem('gp-reader:preferences', JSON.stringify({ uiSize: size }));
  }, uiSize);
  await page.goto('/');
  await button(page, 'Probar con un ejercicio').click();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

test('the sheet grows and shrinks from the timeline, also in full screen', async ({ page }) => {
  await open(page);
  await expect(page.locator('.at-surface svg').first()).toBeVisible();
  const before = await sheet(page);
  const control = await width(page, 'Reproducir');
  await button(page, 'Pantalla completa').click();
  for (let i = 0; i < 5; i++) await button(page, 'Acercar la hoja').click();
  await expect.poll(() => sheet(page)).toBeGreaterThan(before * 1.2);
  expect(await width(page, 'Reproducir')).toBe(control);
  for (let i = 0; i < 10; i++) await button(page, 'Alejar la hoja').click();
  await expect(button(page, 'Alejar la hoja')).toBeDisabled();
  await expect.poll(() => sheet(page)).toBeLessThan(before);
});

test('the size of the interface is chosen in settings and kept', async ({ page }) => {
  await open(page);
  const before = await width(page, 'Reproducir');
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Disposición' }).click();
  await button(page, 'Agrandar la interfaz').click();
  await button(page, 'Agrandar la interfaz').click();
  await expect.poll(() => width(page, 'Reproducir')).toBeCloseTo(before * 1.2, 0);
  await page.reload();
  await button(page, 'Probar con un ejercicio').click();
  await expect.poll(() => width(page, 'Reproducir')).toBeCloseTo(before * 1.2, 0);
});

for (const [size, w, h] of [
  [1.5, 1360, 850],
  [1.5, 1000, 700],
  [1.5, 1920, 1080],
  [0.8, 1360, 850],
] as const)
  test(`every control fits at ${size * 100} % in ${w} × ${h}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await open(page, size);
    for (const name of ['Bucle', 'Reproducir', 'Subir velocidad 5 %', 'Entrenador', 'Más opciones'])
      await expect(button(page, name)).toBeInViewport({ ratio: 1 });
    await expect(page.getByLabel('Vueltas por subida')).toBeInViewport({ ratio: 1 });
    const board = page.locator('[data-practice-neck]');
    expect(
      await board.evaluate(
        (el) => (el.parentElement?.scrollWidth ?? 0) - (el.parentElement?.clientWidth ?? 0),
      ),
    ).toBeLessThanOrEqual(w < 1360 ? 200 : 0);
    const extra = await page.evaluate(() => {
      const { scrollWidth, scrollHeight } = document.documentElement;
      return [scrollWidth - innerWidth, scrollHeight - innerHeight];
    });
    expect(extra).toEqual([0, 0]);
    expect((await page.locator('.viewport').boundingBox())?.height).toBeGreaterThan(100);
  });
