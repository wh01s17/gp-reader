import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';

const exercise = readFileSync('public/ejercicio.alphatex');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const position = (page: Page) => page.getByRole('slider', { name: 'Posición en la canción' });
const bar = async (page: Page) =>
  Number((await page.getByText(/^Compás \d+ de/).textContent())?.match(/\d+/)?.[0]);

async function open(page: Page) {
  await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'mi-tab.alphatex', mimeType: 'text/plain', buffer: exercise });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

async function clickAt(page: Page, fraction: number) {
  const box = await position(page).boundingBox();
  if (!box) throw new Error('no position bar');
  await position(page).click({ position: { x: box.width * fraction, y: box.height / 2 } });
}

test('the position bar jumps to the start of a bar and leaves the loop behind', async ({
  page,
}) => {
  await open(page);
  const tick = () => page.getByTestId('time').getAttribute('data-tick').then(Number);
  await clickAt(page, 0.55);
  await expect.poll(() => bar(page)).toBe(5);
  expect((await tick()) % 3840).toBe(0);

  await page.keyboard.press('l');
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'true');
  await clickAt(page, 0.2);
  await expect.poll(() => bar(page)).toBe(2);
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'false');

  // Tras el clic, las flechas vuelven a moverse de nota en nota.
  await page.keyboard.press('ArrowRight');
  await expect.poll(tick).toBe(3840 + 480);
});

test('dragging the position bar while playing keeps playing', async ({ page }) => {
  await open(page);
  await button(page, 'Reproducir').click();
  const box = await position(page).boundingBox();
  if (!box) throw new Error('no position bar');
  await page.mouse.move(box.x + 8, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2, { steps: 15 });
  await page.mouse.up();
  await expect.poll(() => bar(page)).toBeGreaterThanOrEqual(6);
  await expect(button(page, 'Pausar')).toBeVisible();
});

test('several tracks can share the sheet, and the choice is remembered', async ({ page }) => {
  await open(page);
  const height = async () => (await page.locator('.at-surface').boundingBox())?.height ?? 0;
  const one = await height();
  await expect(button(page, 'Ver en la hoja: Guitarra')).toBeDisabled();
  await button(page, 'Ver en la hoja: Bajo').click();
  await expect.poll(height).toBeGreaterThan(one * 1.4);

  await open(page);
  await expect(button(page, 'Ver en la hoja: Bajo')).toHaveAttribute('aria-pressed', 'true');
  // Quitar la activa deja activa la que queda.
  await button(page, 'Ver en la hoja: Guitarra').click();
  await expect(page.getByRole('button', { name: /^Bajo/ })).toHaveAttribute('aria-current', 'true');
  await expect(button(page, 'Ver en la hoja: Bajo')).toBeDisabled();
  await expect.poll(height).toBeLessThan(one * 1.2);
});

test('in a single line the sheet follows the music sideways', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 700 });
  await open(page);
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Hoja' }).click();
  await page.getByRole('checkbox', { name: 'Todo en una línea' }).check();
  await page.keyboard.press('Escape');
  const viewport = page.locator('.viewport');
  const scroll = () => viewport.evaluate((el) => el.scrollLeft);
  await expect
    .poll(() => viewport.evaluate((el) => el.scrollWidth - el.clientWidth))
    .toBeGreaterThan(500);
  for (let i = 0; i < 5; i++) await page.keyboard.press('Control+ArrowRight');
  await expect.poll(scroll).toBeGreaterThan(300);
  await expect(page.locator('.at-cursor-beat')).toBeInViewport();

  await page.keyboard.press('Home');
  await expect.poll(scroll).toBeLessThan(100);
  await button(page, 'Reproducir').click();
  await expect.poll(scroll, { timeout: 15_000 }).toBeGreaterThan(300);
  await page.locator('.viewport').hover();
  await page.mouse.wheel(0, -300);
  await expect(button(page, 'Volver al cursor')).toBeVisible();
});

test('the sidebar gives the sheet its space and remembers the desktop choice', async ({ page }) => {
  await open(page);
  const tracks = page.getByRole('navigation', { name: 'Pistas' });
  const sound = page.getByRole('region', { name: 'Sonido' });
  const hide = button(page, 'Ocultar panel de pistas y sonido');
  const show = button(page, 'Mostrar panel de pistas y sonido');
  const width = () => page.locator('.viewport').evaluate((el) => el.clientWidth);
  const initial = await width();
  await button(page, 'Silenciar: Guitarra').click();
  await button(page, 'Reproducir').click();
  await hide.click();
  await expect(show).toHaveAttribute('aria-expanded', 'false');
  await expect(tracks).toBeHidden();
  await expect(sound).toBeHidden();
  await expect.poll(width).toBeGreaterThan(initial + 200);
  await expect(button(page, 'Pausar')).toBeVisible();
  await show.press('Enter');
  await expect.poll(width).toBe(initial);
  await expect(button(page, 'Silenciar: Guitarra')).toHaveAttribute('aria-pressed', 'true');
  await hide.click();

  await open(page);
  await expect(show).toBeVisible();
  await expect(tracks).toBeHidden();
  await page.setViewportSize({ width: 390, height: 664 });
  await expect(show).toBeHidden();
  await button(page, 'Pistas y sonido: Guitarra').click();
  await expect(tracks).toBeVisible();
  await expect(sound).toBeVisible();
  await page.setViewportSize({ width: 1360, height: 850 });
  await expect(tracks).toBeHidden();
  await show.click();
  await expect(hide).toHaveAttribute('aria-expanded', 'true');
  await expect(sound).toBeVisible();
});

test('every track takes one line, and only the chosen one opens its details', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  const box = async (locator: ReturnType<typeof button>) => {
    const found = await locator.boundingBox();
    if (!found) throw new Error('Missing mixer control');
    return { ...found, middle: found.y + found.height / 2, end: found.x + found.width };
  };
  const slider = (name: string) => page.getByRole('slider', { name, exact: true });
  const columns: number[][] = [];
  for (const track of ['Guitarra', 'Bajo']) {
    const [name, volume, solo, mute] = [
      await box(button(page, track)),
      await box(slider(`Volumen: ${track}`)),
      await box(button(page, `Solo: ${track}`)),
      await box(button(page, `Silenciar: ${track}`)),
    ];
    for (const control of [volume, solo, mute]) expect(control.middle).toBeCloseTo(name.middle, 0);
    columns.push([name.x, volume.x, solo.x, mute.x].map(Math.round));
  }
  expect(columns[0]).toEqual(columns[1]);

  await expect(slider('Paneo: Guitarra')).toBeVisible();
  await expect(slider('Paneo: Bajo')).toHaveCount(0);
  await button(page, 'Bajo').click();
  await expect(slider('Paneo: Bajo')).toBeVisible();
  await expect(slider('Paneo: Guitarra')).toHaveCount(0);
  const pan = await box(slider('Paneo: Bajo'));
  expect(pan.end).toBeCloseTo((await box(button(page, 'Silenciar: Bajo'))).end, 0);
});
