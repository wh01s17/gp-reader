import { readFileSync } from 'node:fs';
// biome-ignore lint/style/noRestrictedImports: reads the saved file back, outside the app
import { importer, Settings } from '@coderline/alphatab';
import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true });
const guide = (page: Page) => page.getByRole('dialog', { name: 'Canción nueva' });
const option = (page: Page, name: string) => guide(page).getByRole('radio', { name, exact: true });
const editBar = (page: Page) => page.getByRole('region', { name: 'Edición' });

const failures: string[] = [];
test.beforeEach(async ({ page }) => {
  failures.length = 0;
  page.on('pageerror', (error) => failures.push(error.message));
  await page.goto('/');
});
test.afterEach(() => expect(failures).toEqual([]));

async function start(page: Page, title: string) {
  await guide(page).getByRole('button', { name: 'Empezar a escribir' }).click();
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(editBar(page)).toBeVisible({ timeout: 15_000 });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

async function type(page: Page, keys: string) {
  for (const key of keys.split(' ')) await page.keyboard.press(key);
}

async function save(page: Page) {
  const file = page.waitForEvent('download');
  await page.keyboard.press('Control+s');
  const bytes = readFileSync(await (await file).path());
  return importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(bytes), new Settings());
}

test('the guide sets up a jazz song, ready to write and to keep', async ({ page }) => {
  await button(page, 'Nueva').click();
  await guide(page).getByLabel('Título').fill('Mi tema');
  await option(page, 'Jazz').check();
  await button(page, 'Siguiente').click();
  await expect(option(page, 'En las corcheas')).toBeChecked();
  await expect(guide(page).getByLabel('Negras por minuto')).toHaveValue('140');
  await guide(page).getByLabel('Cantidad de compases').fill('2');
  await button(page, 'Siguiente').click();
  await option(page, 'Menor').check();
  await option(page, 'G').check();
  await expect(guide(page)).toContainText('2 bemoles');
  await guide(page).getByLabel('Bajo', { exact: true }).check();
  await start(page, 'Mi tema');

  // Parte en corcheas, y avanzar desde el final agrega compases.
  await type(page, '5 ArrowRight 7 ArrowRight 8 ArrowRight 5 ArrowRight');
  await type(page, '5 ArrowRight 7 ArrowRight 8 ArrowRight 5 ArrowRight');
  await type(page, '- - 3 ArrowRight 3 ArrowRight');
  await expect(editBar(page)).toContainText('Compás 3');
  const score = await save(page);
  expect(score.masterBars.map((bar) => bar.tripletFeel)).toEqual([2, 2, 2]);
  expect([score.title, score.tempo]).toEqual(['Mi tema', 140]);
  expect(score.tracks.map((track) => track.staves[0]?.bars.length)).toEqual([3, 3]);
  const bars = score.tracks[0]?.staves[0]?.bars;
  expect(bars?.map((bar) => bar.keySignature)).toEqual([-2, -2, -2]);
  expect(bars?.[0]?.voices[0]?.beats.map((beat) => beat.duration)).toEqual(Array(8).fill(8));

  await page.reload();
  await page.getByRole('button', { name: /^Mi tema/ }).click();
  await expect(page.getByRole('heading', { name: 'Mi tema' })).toBeVisible();
});

test('swing can be turned off, and another style does not bring it back', async ({ page }) => {
  await button(page, 'Nueva').click();
  await option(page, 'Jazz').check();
  await button(page, '2. Ritmo').click();
  await option(page, 'Sin swing').check();
  await button(page, '1. Estilo').click();
  await option(page, 'Blues').check();
  await expect(guide(page)).toContainText('Blues: 4/4, 90 BPM, sin swing, 12 compases');
  await button(page, '2. Ritmo').click();
  await option(page, '6/8').check();
  await expect(guide(page)).toContainText('no lleva swing');
});

test('bars are added, inserted and deleted, with undo', async ({ page }) => {
  await button(page, 'Nueva').click();
  await button(page, '2. Ritmo').click();
  await guide(page).getByLabel('Cantidad de compases').fill('1');
  await start(page, 'Sin título');
  const count = page.getByText(/^Compás \d+ de \d+$/);
  await expect(button(page, 'Borrar compás')).toBeDisabled();
  // Un compás vacío no se multiplica solo.
  await type(page, 'ArrowRight ArrowRight');
  await expect(count).toHaveText('Compás 1 de 1');
  await button(page, 'Agregar compás al final').click();
  await expect(count).toHaveText('Compás 2 de 2');
  await type(page, '7 Control+Insert');
  await expect(count).toHaveText('Compás 2 de 3');
  await button(page, 'Borrar compás').click();
  await expect(count).toHaveText('Compás 2 de 2');
  await type(page, 'Control+z Control+z Control+z Control+z');
  await expect(count).toHaveText('Compás 1 de 1');
});

test('a piano song opens with its keyboard', async ({ page }) => {
  await button(page, 'Nueva').click();
  await button(page, '3. Tono e instrumentos').click();
  await guide(page).getByLabel('Piano').check();
  await guide(page).getByLabel('Guitarra', { exact: true }).uncheck();
  await expect(guide(page).getByLabel('Piano')).toBeDisabled();
  await start(page, 'Sin título');
  await expect(button(page, 'Teclado')).toHaveAttribute('aria-pressed', 'true');
});

test('a piano being written is still a piano after a reload', async ({ page }) => {
  await button(page, 'Nueva').click();
  await guide(page).getByLabel('Título').fill('Para piano');
  await button(page, '3. Tono e instrumentos').click();
  await guide(page).getByLabel('Piano', { exact: true }).check();
  await guide(page).getByLabel('Guitarra', { exact: true }).uncheck();
  await start(page, 'Para piano');
  await type(page, 'c ArrowRight d ArrowRight e');
  await expect(page.getByText('Cambios guardados')).toBeVisible();
  await page.reload();
  await button(page, /^Para piano/).click();
  await expect(button(page, 'Tono de Piano: 0')).toBeVisible();
  await expect(button(page, 'Tablatura')).toBeDisabled();
});

test('a string quartet starts with its four instruments together', async ({ page }) => {
  await button(page, 'Nueva').click();
  await guide(page).getByLabel('Título').fill('Cuarteto');
  await button(page, '3. Tono e instrumentos').click();
  await option(page, 'Cuarteto de cuerdas').check();
  await start(page, 'Cuarteto');
  await expect(button(page, 'Orquesta')).toHaveAttribute('aria-pressed', 'true');
  await type(page, 'c d e f');
  const score = await save(page);
  expect(score.tracks.map((track) => track.name)).toEqual([
    'Violín I',
    'Violín II',
    'Viola',
    'Violonchelo',
  ]);
  expect(score.tracks.map((track) => track.staves[0]?.bars[0]?.clef)).toEqual([4, 4, 1, 3]);
});
