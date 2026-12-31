import { readFileSync } from 'node:fs';
// biome-ignore lint/style/noRestrictedImports: reads the saved file back, outside the app
import { importer, Settings } from '@coderline/alphatab';
import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true });
const editBar = (page: Page) => page.getByRole('region', { name: 'Edición' });
const mark = (page: Page) => page.locator('.edit-cursor');

const failures: string[] = [];
test.beforeEach(({ page }) => {
  failures.length = 0;
  page.on('pageerror', (error) => failures.push(error.message));
});
test.afterEach(() => expect(failures).toEqual([]));

async function open(page: Page, song: string) {
  await page.goto('/');
  const buffer = Buffer.from(`\\title "Para editar" . ${song}`);
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'cancion.alphatex', mimeType: 'text/plain', buffer });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

async function type(page: Page, keys: string) {
  for (const key of keys.split(' ')) await page.keyboard.press(key);
}

/** Por tiempo del primer compás, las notas como suenan en MIDI y su figura. */
async function saved(page: Page, staff = 0): Promise<string[]> {
  const file = page.waitForEvent('download');
  await page.keyboard.press('Control+s');
  const bytes = new Uint8Array(readFileSync(await (await file).path()));
  const score = importer.ScoreLoader.loadScoreFromBytes(bytes, new Settings());
  const beats = score.tracks[0]?.staves[staff]?.bars[0]?.voices[0]?.beats ?? [];
  return beats.map((beat) => {
    const notes = beat.notes.map((n) => `${n.isTieDestination ? '=' : ''}${n.realValue}`);
    return `${notes.join('+') || 'r'}/${beat.duration}`;
  });
}

const GUITAR = '\\track "Guitarra" \\staff {score tabs} \\instrument 25 \\ks g r.1 | r.1';
const PIANO =
  '\\track "Piano" \\staff {score} \\instrument 0 \\clef g2 r.1 | r.1 \\staff {score} \\clef f4 r.1 | r.1';

test('a guitar part is written on the staff alone, by letters', async ({ page }) => {
  await open(page, GUITAR);
  await button(page, 'Partitura').click();
  await button(page, 'Tablatura').click();
  await type(page, 'Shift+E');
  await expect(editBar(page)).toBeVisible();
  await expect(button(page, 'Tablatura')).toHaveAttribute('aria-pressed', 'false');
  // Fa es sostenido por la armadura. El Mi baja a bemol, y el Si se liga.
  await type(page, 'g ArrowRight f ArrowRight e Alt+ArrowDown ArrowRight b ArrowRight');
  await expect(editBar(page)).toContainText('Compás 2, tiempo 1');
  expect(await saved(page)).toEqual(['55/4', '54/4', '51/4', '47/4']);
  await type(page, 'l');
  await expect(button(page, 'Ligar')).toHaveAttribute('aria-pressed', 'true');
});

test('a second click writes the note, and chords grow line by line', async ({ page }) => {
  await open(page, GUITAR);
  await button(page, 'Partitura').click();
  await button(page, 'Editar').click();
  await button(page, 'Escribir en la partitura').click();
  await expect(mark(page)).toHaveClass(/on-staff/);
  const spot = async () => {
    const box = await mark(page).boundingBox();
    if (!box) throw new Error('No cursor');
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, step: box.height };
  };
  // Un clic aparte solo mueve el cursor.
  const from = await spot();
  await page.mouse.click(from.x, from.y + from.step * 1.4);
  await expect(editBar(page)).toContainText('otro clic la escribe');
  await expect(button(page, 'Deshacer')).toBeDisabled();
  const at = await spot();
  await page.mouse.click(at.x, at.y);
  await expect(button(page, 'Deshacer')).toBeEnabled();
  await expect(button(page, 'Escribir nota')).toBeDisabled();
  await type(page, 'ArrowUp ArrowUp Enter');
  await button(page, 'Sostenido').click();
  await expect(button(page, 'Sostenido')).toHaveAttribute('aria-pressed', 'true');
  const [first = ''] = await saved(page);
  expect(first).toMatch(/^\d+\+\d+\/4$/);
  await button(page, 'Borrar nota').click();
  expect((await saved(page))[0]).toMatch(/^\d+\/4$/);
  // Un número lleva el cursor a la tablatura.
  await type(page, '7');
  await expect(button(page, 'Escribir en la tablatura')).toHaveAttribute('aria-pressed', 'true');
});

test('a piano is written on both staves', async ({ page }) => {
  await open(page, PIANO);
  await button(page, 'Editar').click();
  await type(page, 'c # # ArrowRight # c');
  expect(await saved(page)).toEqual(['72/4', '73/4']);
  // Más abajo de las líneas adicionales sigue el otro pentagrama.
  await type(page, 'Home');
  for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowDown');
  await type(page, 'c');
  expect(await saved(page, 1)).toEqual(['60/4']);
});
