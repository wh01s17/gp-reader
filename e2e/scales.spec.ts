import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const notes = (page: Page) => page.getByTestId('scale-note');
const texts = async (page: Page) => [...new Set(await notes(page).allTextContents())].sort();

async function open(page: Page, tex: string) {
  await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'escala.alphatex', mimeType: 'text/plain', buffer: Buffer.from(tex) });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}
const song = (capo = 0) =>
  `\\track "A" \\staff {tabs} \\tuning e4 b3 g3 d3 a2 e2 \\capo ${capo} :1 0.6 | 3.5`;

async function choose(page: Page, root: string, scale: string) {
  await page.keyboard.press('e');
  await page.getByLabel('Tónica').selectOption({ label: root });
  await page.getByLabel('Escala', { exact: true }).selectOption({ label: scale });
  await page.keyboard.press('Escape');
}

test('C major on every string, with its root and its thirds and fifths', async ({ page }) => {
  await open(page, song());
  await button(page, 'Escala').click();
  await page.getByLabel('Tónica').selectOption({ label: 'C' });
  await expect(page.getByLabel('Escala', { exact: true })).toHaveValue('major');
  expect(await texts(page)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
  // Seis cuerdas, trastes 0 a 24: 88 posiciones de la escala.
  const expected = [64, 59, 55, 50, 45, 40].flatMap((string) =>
    Array.from({ length: 25 }, (_, fret) => (string + fret) % 12).filter((pitch) =>
      [0, 2, 4, 5, 7, 9, 11].includes(pitch),
    ),
  );
  await expect(notes(page)).toHaveCount(expected.length);
  await expect(page.locator('.degree.root')).toHaveCount(expected.filter((p) => p === 0).length);
  // La que suena sigue aparte.
  await expect(page.getByTestId('neck-note')).toHaveText('E');

  await page.getByRole('radio', { name: 'Intervalos' }).check();
  expect(await texts(page)).toEqual(['1', '2', '3', '4', '5', '6', '7']);
  await expect(page.getByTestId('neck-note')).toHaveText('3');
  await page.getByLabel('Escala', { exact: true }).selectOption({ label: 'Menor natural' });
  expect(await texts(page)).toEqual(['1', '2', '4', '5', '♭3', '♭6', '♭7']);
});

test('pointing at a note says its interval, and the scale is kept with the song', async ({
  page,
}) => {
  await open(page, song());
  await choose(page, 'C', 'Mayor');
  const neck = page.locator('[data-practice-neck]');
  // La cuerda 1 al aire: Mi.
  await neck.hover({ position: { x: 15, y: 10 } });
  await expect(neck.getByText('E4 · tercera mayor')).toBeVisible();
  await open(page, song());
  await expect(button(page, 'Escala: C, mayor')).toBeVisible();
  await expect(notes(page).first()).toBeVisible();
  await button(page, 'Escala: C, mayor').click();
  await page.getByLabel('Tónica').selectOption({ label: 'Ninguna' });
  await expect(notes(page)).toHaveCount(0);
  await expect(button(page, 'Escala')).toBeVisible();
});

test('follows the tuning and the capo, mirrors for left-handed and reaches the keyboard', async ({
  page,
}) => {
  await open(page, song(2));
  await choose(page, 'D', 'Solo la tónica');
  // Con cejilla en el 2 no hay nada antes de ella: de los Re, en cada cuerda, los trastes 2 a 24.
  const count = (tuning: number[]) =>
    tuning.reduce(
      (sum, string) =>
        sum +
        Array.from({ length: 23 }, (_, i) => string + 2 + i).filter((m) => m % 12 === 2).length,
      0,
    );
  await expect(notes(page)).toHaveCount(count([64, 59, 55, 50, 45, 40]));
  await page.getByRole('button', { name: /^Afinación de A/ }).click();
  await button(page, 'Bajar la cuerda 6').click();
  await button(page, 'Bajar la cuerda 6').click();
  await page.keyboard.press('Escape');
  await expect(notes(page)).toHaveCount(count([64, 59, 55, 50, 45, 38]));

  const x = async () => (await notes(page).first().boundingBox())?.x ?? 0;
  const right = await x();
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Mástil' }).click();
  await page.getByRole('checkbox', { name: /zurd/i }).check();
  await page.keyboard.press('Escape');
  expect(await x()).not.toBeCloseTo(right, 0);

  await page.keyboard.press('k');
  await expect(page.getByTestId('scale-key')).toHaveCount(7);
});

test('the button fits in the narrowest phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, song());
  await expect(button(page, 'Escala')).toBeInViewport({ ratio: 1 });
  await expect(button(page, 'Ajustes')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
});

test('finds the scale of what is played, in the whole track or in some bars', async ({ page }) => {
  // La menor pentatónica, y después un compás en Do mayor.
  await open(
    page,
    '\\track "A" \\staff {tabs} :4 5.6 8.6 5.5 7.5 | 5.4 7.4 5.3 7.4 | :8 3.5 0.4 2.4 3.4 0.3 2.3 0.2 1.2',
  );
  await page.getByLabel('Último compás del bucle').fill('2');
  await page.getByLabel('Último compás del bucle').press('Enter');
  await button(page, 'Escala').click();
  const finder = page.getByRole('region', { name: 'Buscar la escala' });
  await finder.getByRole('button', { name: 'Compases 1 a 2' }).click();
  await finder.getByRole('status').getByRole('button').first().click();
  await expect(page.getByLabel('Escala', { exact: true })).toHaveValue('pentatonic-minor');
  expect(await texts(page)).toEqual(['A', 'C', 'D', 'E', 'G']);
  await finder.getByRole('button', { name: 'Toda la pista' }).click();
  await expect(finder.getByRole('status')).toContainText('menor natural');
});
