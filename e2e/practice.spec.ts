import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';

const exercise = readFileSync('public/ejercicio.alphatex');
const speed = (page: Page) => page.getByLabel('Velocidad en porcentaje');
const loop = (page: Page) => page.getByRole('button', { name: 'Bucle', exact: true });
const trainer = (page: Page) => page.getByRole('button', { name: 'Entrenador', exact: true });
const bar = async (page: Page) =>
  Number((await page.getByText(/^Compás \d+ de/).textContent())?.match(/\d+/)?.[0]);

async function openFile(page: Page) {
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'mi-tab.alphatex', mimeType: 'text/plain', buffer: exercise });
  await expect(page.getByRole('heading', { name: 'Ejercicio en Mi menor' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Reproducir' })).toBeEnabled({ timeout: 15_000 });
}

/** Ticks por segundo medidos en la página, sin contar el salto inicial. */
function tickRate(page: Page) {
  return page.getByTestId('time').evaluate(async (el) => {
    const sample = () =>
      new Promise<[number, number]>((resolve) => {
        const observer = new MutationObserver(() => {
          observer.disconnect();
          resolve([performance.now(), Number((el as HTMLElement).dataset.tick)]);
        });
        observer.observe(el, { attributes: true });
      });
    await new Promise((resolve) => setTimeout(resolve, 1200));
    const [t0, tick0] = await sample();
    await new Promise((resolve) => setTimeout(resolve, 2000));
    const [t1, tick1] = await sample();
    return ((tick1 - tick0) / (t1 - t0)) * 1000;
  });
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto('/');
});

test('opens the exercise with tablature and the music font loaded', async ({ page }) => {
  await page.getByRole('button', { name: 'Probar con un ejercicio' }).click();
  await expect(page.locator('.at-surface svg').first()).toBeVisible({ timeout: 15_000 });
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => /alphatab/i.test(f.family)).map((f) => f.status);
  });
  expect(fonts).toContain('loaded');
  await expect(page.getByRole('button', { name: /^Guitarra/ })).toHaveAttribute(
    'aria-current',
    'true',
  );
});

test('a broken file explains itself and keeps the current song', async ({ page }) => {
  await openFile(page);
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'roto.gp5', mimeType: '', buffer: Buffer.from([1, 2, 3, 4, 5]) });
  await expect(page.getByRole('alert')).toContainText('Guitar Pro');
  await expect(page.getByRole('heading', { name: 'Ejercicio en Mi menor' })).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Pausar' })).toBeVisible();
});

test('a second song opened while playing is ready to play', async ({ page }) => {
  await openFile(page);
  await page.keyboard.press('-');
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Pausar' })).toBeVisible();

  const second = exercise.toString().replace('Ejercicio en Mi menor', 'Otra canción');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'otra.alphatex', mimeType: 'text/plain', buffer: Buffer.from(second) });
  await expect(page.getByRole('heading', { name: 'Otra canción' })).toBeVisible();
  await expect(speed(page)).toHaveValue('100');
  await page.getByRole('button', { name: 'Reproducir' }).click();
  await expect(page.getByRole('button', { name: 'Pausar' })).toBeVisible();
  await expect.poll(() => bar(page), { timeout: 10_000 }).toBeGreaterThan(1);
});

test('the speed can be written in BPM', async ({ page }) => {
  await openFile(page);
  const field = page.getByRole('spinbutton', { name: 'Velocidad en BPM' });
  const bpm = (value: number) => page.getByRole('button', { name: `${value} BPM`, exact: true });
  await bpm(100).click();
  await expect(field).toBeFocused();
  await field.fill('500');
  await field.press('Enter');
  await expect(field).toBeVisible();
  await field.press('Escape');
  await expect(bpm(100)).toBeFocused();

  await bpm(100).click();
  await field.fill('73');
  await field.press('Enter');
  await expect(bpm(73)).toBeVisible();
  await expect(speed(page)).toHaveValue('73');
  await page.getByRole('button', { name: 'Subir velocidad 5 %' }).click();
  await expect(bpm(75)).toBeVisible();

  // También mientras suena, y con el botón de confirmar.
  await page.getByRole('button', { name: 'Reproducir' }).click();
  await bpm(75).click();
  await field.fill('50');
  await page.getByRole('button', { name: 'Confirmar BPM' }).click();
  await expect(bpm(50)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pausar' })).toBeVisible();
  const rate = await tickRate(page);
  expect(rate).toBeGreaterThan(800 * 0.9);
  expect(rate).toBeLessThan(800 * 1.1);
});

test('speed is one key away and halves the playback rate live', async ({ page }) => {
  await openFile(page);
  for (let i = 0; i < 6; i++) await page.keyboard.press('-');
  await expect(speed(page)).toHaveValue('70');
  await expect(page.getByText('70 BPM')).toBeVisible();
  await expect(speed(page)).toHaveAccessibleDescription('70 BPM');
  await page.keyboard.press('0');
  await expect(speed(page)).toHaveValue('100');

  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Pausar' })).toBeVisible();
  const full = await tickRate(page);
  await speed(page).fill('50');
  await speed(page).press('Enter');
  const half = await tickRate(page);
  await expect(page.getByRole('button', { name: 'Pausar' })).toBeVisible();
  expect(full).toBeGreaterThan(1550);
  expect(half / full).toBeCloseTo(0.5, 1.5);
});

test('arrows step by note while paused and Ctrl steps by bar', async ({ page }) => {
  await openFile(page);
  const tick = () => page.getByTestId('time').getAttribute('data-tick').then(Number);
  await page.keyboard.press('ArrowRight');
  await expect.poll(tick).toBeGreaterThan(0);
  const oneNote = await tick();
  expect(oneNote).toBeLessThan(3840);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(tick).toBe(oneNote * 2);
  await page.keyboard.press('Control+ArrowRight');
  await page.keyboard.press('Control+ArrowRight');
  await expect.poll(() => bar(page)).toBe(3);
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => bar(page)).toBe(2);
  await page.keyboard.press('Home');
  await expect.poll(tick).toBe(0);

  await page.keyboard.press('l');
  await page.keyboard.press('Control+ArrowRight');
  await page.waitForTimeout(300);
  expect(await bar(page)).toBe(1);
});

test('the sheet follows the cursor while paused', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 480 });
  await openFile(page);
  const cursor = page.locator('.at-cursor-bar');
  for (let i = 0; i < 7; i++) await page.keyboard.press('Control+ArrowRight');
  await expect.poll(() => bar(page)).toBe(8);
  await expect(cursor).toBeInViewport({ ratio: 0.9 });
  await page.keyboard.press('Home');
  await expect.poll(() => bar(page)).toBe(1);
  await expect(cursor).toBeInViewport({ ratio: 0.9 });
});

test('arrows jump whole bars while playing without stopping', async ({ page }) => {
  await openFile(page);
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Pausar' })).toBeVisible();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await expect.poll(() => bar(page)).toBe(5);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(() => bar(page)).toBe(3);
  await expect(page.getByRole('button', { name: 'Pausar' })).toBeVisible();
});

test('space plays after clicking a speed button instead of repeating it', async ({ page }) => {
  await openFile(page);
  await page.getByRole('button', { name: 'Bajar velocidad 5 %' }).click();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Pausar' })).toBeVisible();
  await expect(speed(page)).toHaveValue('95');
});

test('clicking play leaves the space bar free to pause', async ({ page }) => {
  await openFile(page);
  await page.getByRole('button', { name: 'Reproducir' }).click();
  const pause = page.getByRole('button', { name: 'Pausar' });
  await expect(pause).toBeVisible();
  await expect(pause).not.toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.getByRole('button', { name: 'Reproducir' })).toBeVisible();
});

test('loop returns to its first bar and the trainer stops at the target', async ({ page }) => {
  await openFile(page);
  await page.getByLabel('Último compás del bucle').fill('3');
  await page.getByLabel('Último compás del bucle').press('Enter');
  await page.getByLabel('Primer compás del bucle').fill('3');
  await page.getByLabel('Primer compás del bucle').press('Enter');
  await expect(loop(page)).toHaveAttribute('aria-pressed', 'true');

  await page.getByLabel('Velocidad final del entrenador').fill('200');
  await page.getByLabel('Velocidad final del entrenador').press('Enter');
  await page.getByLabel('Velocidad inicial del entrenador').fill('190');
  await page.getByLabel('Velocidad inicial del entrenador').press('Enter');
  await page.getByLabel('Vueltas por subida').fill('1');
  await page.getByLabel('Vueltas por subida').press('Enter');
  await page.keyboard.press('Shift+L');
  await expect(trainer(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(speed(page)).toHaveValue('190');

  await page.keyboard.press('Space');
  await expect(speed(page)).toHaveValue('195', { timeout: 5000 });
  await expect(speed(page)).toHaveValue('200', { timeout: 5000 });
  await page.waitForTimeout(2500);
  await expect(speed(page)).toHaveValue('200');
  expect(await bar(page)).toBe(3);

  await page.keyboard.press('-');
  await expect(trainer(page)).toHaveAttribute('aria-pressed', 'false');
});

test('dragging over the tab loops across bars, clicking outside leaves the loop', async ({
  page,
}) => {
  await openFile(page);
  const sheet = page.locator('.at-surface');
  await expect(sheet.locator('svg').first()).toBeVisible();
  await page.waitForTimeout(300);
  const box = await sheet.boundingBox();
  if (!box) throw new Error('no sheet');
  const y = box.y + 90;
  await page.mouse.move(box.x + box.width * 0.3, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, y, { steps: 8 });
  await page.mouse.move(box.x + box.width * 0.9, y, { steps: 8 });
  await page.mouse.up();
  await expect(loop(page)).toHaveAttribute('aria-pressed', 'true');
  const from = Number(await page.getByLabel('Primer compás del bucle').inputValue());
  const to = Number(await page.getByLabel('Último compás del bucle').inputValue());
  expect(to).toBeGreaterThan(from);
  await expect(page.locator('.at-selection div').first()).toBeAttached();

  await page.mouse.click(box.x + box.width * 0.12, y);
  if (from > 1) await expect(loop(page)).toHaveAttribute('aria-pressed', 'false');
});

test('remembers speed, loop and track per song', async ({ page }) => {
  await openFile(page);
  await page.getByRole('button', { name: /^Bajo/ }).click();
  await speed(page).fill('65');
  await speed(page).press('Enter');
  await page.getByLabel('Último compás del bucle').fill('4');
  await page.getByLabel('Último compás del bucle').press('Enter');
  await page.reload();
  await openFile(page);
  await expect(speed(page)).toHaveValue('65');
  await expect(loop(page)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('Último compás del bucle')).toHaveValue('4');
  await expect(page.getByRole('button', { name: /^Bajo/ })).toHaveAttribute('aria-current', 'true');
});

test('solo and mute from the keyboard act on the active track', async ({ page }) => {
  await openFile(page);
  await page.keyboard.press('m');
  await expect(page.getByRole('button', { name: 'Silenciar: Guitarra' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('button', { name: 'Silenciar: Bajo' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
});

test('a backward drag loops notes two through four within a bar', async ({ page }) => {
  await openFile(page);
  const fret = (n: number) =>
    page.locator('.at-surface text', { hasText: new RegExp(`^${n}$`) }).first();
  const tick = () => page.getByTestId('time').getAttribute('data-tick').then(Number);
  await fret(2).dragTo(fret(3), { steps: 10 });
  await expect(loop(page)).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(tick).toBe(480);
  await page.keyboard.press('Space');
  await expect.poll(tick).toBeGreaterThan(1440);
  await expect.poll(tick).toBeLessThan(960);
  await page.keyboard.press('Space');
  await page.keyboard.press('Home');
  await expect.poll(tick).toBe(480);
  await fret(0).click();
  await expect(loop(page)).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('l');
  await expect.poll(tick).toBe(480);
});

test('the note loop survives reopening and repeating from the selection menu', async ({ page }) => {
  await openFile(page);
  const fret = (n: number) =>
    page.locator('.at-surface text', { hasText: new RegExp(`^${n}$`) }).first();
  const tick = () => page.getByTestId('time').getAttribute('data-tick').then(Number);
  await fret(3).dragTo(fret(2), { steps: 10 });
  await expect.poll(tick).toBe(480);
  await page.reload();
  await openFile(page);
  await expect.poll(tick).toBe(480);
  await loop(page).click();
  await page.keyboard.press('Home');
  await expect.poll(tick).toBe(0);
  await page.getByRole('button', { name: 'Opciones de la selección' }).click();
  await page.getByRole('menuitem', { name: 'Repetir selección' }).click();
  await expect.poll(tick).toBe(480);
});
