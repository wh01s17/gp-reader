import { expect, type Page, test } from '@playwright/test';

/** Playwright no emula un teléfono en Firefox: ahí quedan el tamaño y el toque. */
const onChromium = process.env.BROWSER !== 'firefox';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** Lo que sobra de página: en un teléfono todo cabe en la pantalla. */
const overflow = (page: Page) =>
  page.evaluate(() => {
    const { scrollWidth, scrollHeight } = document.documentElement;
    return [scrollWidth - innerWidth, scrollHeight - innerHeight];
  });
const sheetHeight = async (page: Page) =>
  (await page.locator('.viewport').boundingBox())?.height ?? 0;

async function practice(page: Page) {
  await page.goto('/');
  await button(page, 'Probar con un ejercicio').tap();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

test.use({ isMobile: onChromium, hasTouch: true });

for (const [name, width, height] of [
  ['a small phone', 360, 640],
  ['a phone', 390, 664],
  ['a small phone on its side', 568, 320],
  ['a phone on its side', 844, 340],
] as const)
  test(`${name} shows the home and every practice control without scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('[data-home-neck] svg')).toBeInViewport({ ratio: 0.99 });
    expect(await overflow(page)).toEqual([0, 0]);

    await practice(page);
    for (const control of ['Reproducir', 'Bajar velocidad 5 %', 'Subir velocidad 5 %', 'Bucle'])
      await expect(button(page, control)).toBeInViewport({ ratio: 1 });
    expect(await sheetHeight(page)).toBeGreaterThan(150);
    expect(await overflow(page)).toEqual([0, 0]);

    // Un toque de verdad: falla si otra cosa queda encima.
    await button(page, 'Subir velocidad 5 %').tap();
    await expect(page.getByLabel('Velocidad en porcentaje')).toHaveValue('105');
    await button(page, 'Bucle').tap();
    await expect(page.getByLabel('Primer compás del bucle')).toBeInViewport({ ratio: 1 });
    await button(page, 'Reproducir').tap();
    await expect(button(page, 'Pausar')).toBeVisible();
  });

test('on a phone the tracks open over the sheet and close on choosing one', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await practice(page);
  await expect(button(page, 'Metrónomo')).toBeHidden();
  await button(page, 'Pistas y sonido: Guitarra').tap();
  await expect(button(page, 'Metrónomo')).toBeVisible();
  await button(page, 'Bajo').tap();
  await expect(button(page, 'Metrónomo')).toBeHidden();
  await expect(button(page, 'Pistas y sonido: Bajo')).toBeVisible();
  await button(page, 'Silenciar: pista activa').tap();
  await expect(button(page, 'Silenciar: pista activa')).toHaveAttribute('aria-pressed', 'true');
});

test('on a phone the sections are a list with the current one in full', async ({ page }) => {
  await page.goto('/');
  const names = ['Intro', 'Verso', 'En un sueño inmóvil', 'Verso', 'Final'];
  const tex = `\\track "G" \\staff {tabs} ${names.map((name) => `\\section "${name}" :1 5.4 | 7.4`).join(' | ')}`;
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'partes.alphatex', mimeType: 'text/plain', buffer: Buffer.from(tex) });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  const list = page.getByRole('combobox', { name: 'Sección' });
  const shown = () => list.locator('option:checked');
  for (const [width, height] of [
    [844, 340],
    [360, 640],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(list).toBeInViewport({ ratio: 1 });
    expect(await overflow(page)).toEqual([0, 0]);
    expect(await sheetHeight(page)).toBeGreaterThan(110);
  }
  await expect(shown()).toHaveText('Intro (compás 1)');
  await list.selectOption('En un sueño inmóvil (compás 5)');
  await expect(page.getByText('Compás 5 de 10')).toBeVisible();
  await button(page, 'Sección siguiente').tap();
  await expect(shown()).toHaveText('Verso (compás 7)');
  await button(page, 'Sección anterior').tap();
  await expect(page.getByText('Compás 5 de 10')).toBeVisible();
});

test('on a phone one board opens at a time and follows the notes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await practice(page);
  await button(page, 'Mástil').tap();
  await expect(page.locator('[data-practice-neck]')).toBeVisible();
  await button(page, 'Teclado').tap();
  await expect(page.locator('[data-practice-neck]')).toBeHidden();
  const board = page.getByRole('img', { name: /^Teclado/ });
  await expect(board).toBeVisible();
  // La primera nota es el Mi grave: el panel se corre hasta su tecla.
  await expect(board.locator('.current')).toBeInViewport({ ratio: 0.9 });
  expect(await sheetHeight(page)).toBeGreaterThan(110);
});

test('a phone can jump and step by bar, play and stop by touch', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await practice(page);
  await button(page, 'Compás 1 de 8').tap();
  await page.getByRole('spinbutton', { name: 'Ir al compás' }).fill('5');
  await button(page, 'Confirmar salto').tap();
  await expect(button(page, 'Compás 5 de 8')).toBeVisible();
  await button(page, 'Compás anterior').tap();
  await expect(button(page, 'Compás 4 de 8')).toBeVisible();
  await button(page, 'Compás siguiente').tap();
  await expect(button(page, 'Compás 5 de 8')).toBeVisible();
  await button(page, 'Reproducir').tap();
  await expect(button(page, 'Pausar')).toBeVisible();
  await button(page, 'Detener').tap();
  await expect(button(page, 'Compás 1 de 8')).toBeVisible();
});
