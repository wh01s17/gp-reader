import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';

/** Playwright no emula un teléfono en Firefox: ahí quedan el tamaño y el toque. */
const onChromium = process.env.BROWSER !== 'firefox';

const exercise = readFileSync('public/ejercicio.alphatex', 'utf8');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true });
const tabs = (page: Page) => page.getByRole('navigation', { name: 'Tablaturas abiertas' });
const tab = (page: Page, name: string) => tabs(page).getByRole('button', { name, exact: true });
const speed = (page: Page) => field(page, 'Velocidad en porcentaje');
const tick = (page: Page) => page.getByTestId('time').getAttribute('data-tick').then(Number);
const item = (page: Page, name: string) => page.getByRole('menuitem', { name, exact: true });

const ready = (page: Page) => expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });

async function openFile(page: Page, title: string, tex = exercise) {
  await page.getByTestId('file').setInputFiles({
    name: `${title}.alphatex`,
    mimeType: 'text/plain',
    buffer: Buffer.from(tex.replace('Ejercicio en Mi menor', title)),
  });
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await ready(page);
}

async function setField(page: Page, name: string, value: number) {
  await field(page, name).fill(String(value));
  await field(page, name).press('Enter');
}

async function loop(page: Page, first: number, last: number) {
  await setField(page, 'Último compás del bucle', last);
  await setField(page, 'Primer compás del bucle', first);
  await expect(field(page, 'Último compás del bucle')).toHaveValue(String(last));
}

/** El centro de un compás de la hoja, por la marca del cursor. */
async function pointAt(page: Page, bar: number) {
  await button(page, 'Volver al inicio').click();
  for (let i = 1; i < bar; i++) await page.keyboard.press('Control+ArrowRight');
  await expect(button(page, `Compás ${bar} de 8`)).toBeVisible();
  // El cursor llega con una animación.
  await page.waitForTimeout(400);
  const box = await page.locator('.at-cursor-bar').boundingBox();
  if (!box) throw new Error('no cursor');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto('/');
});

test('each tab keeps its own speed, loop, track, mix and place', async ({ page }) => {
  await openFile(page, 'Primera');
  // Una sola no se puede cerrar.
  await expect(tabs(page).getByRole('button')).toHaveCount(1);
  await setField(page, 'Velocidad en porcentaje', 70);
  await loop(page, 2, 4);
  await button(page, 'Compás siguiente').click();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('m');
  await expect.poll(() => tick(page)).toBe(2 * 3840 + 480);

  await openFile(page, 'Segunda');
  await expect(speed(page)).toHaveValue('100');
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'false');
  await expect(button(page, 'Silenciar: Guitarra')).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: /^Bajo/ }).click();
  await setField(page, 'Velocidad en porcentaje', 120);
  await page.keyboard.press('Space');
  await expect(button(page, 'Pausar')).toBeVisible();
  await expect.poll(() => tick(page)).toBeGreaterThan(960);

  await tab(page, 'Primera').click();
  await expect(tab(page, 'Primera')).toHaveAttribute('aria-current', 'page');
  await ready(page);
  await expect(speed(page)).toHaveValue('70');
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'true');
  await expect(field(page, 'Primer compás del bucle')).toHaveValue('2');
  await expect(button(page, 'Silenciar: Guitarra')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: /^Guitarra/ })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await expect.poll(() => tick(page)).toBe(2 * 3840 + 480);

  await page.keyboard.press('.');
  await expect(page.getByRole('heading', { name: 'Segunda' })).toBeVisible();
  await ready(page);
  await expect(speed(page)).toHaveValue('120');
  await expect.poll(() => tick(page)).toBeGreaterThan(960);
  await expect(page.getByRole('button', { name: /^Bajo/ })).toHaveAttribute('aria-current', 'true');
});

test('the title and the artist are always on the tab, and only there', async ({ page }) => {
  const by = (artist: string) => exercise.replace('GP Reader', artist);
  const header = page.locator('header').first();
  const alone = async () => {
    await expect(header).not.toContainText('banda', { useInnerText: true });
    // Queda para los lectores de pantalla, sin ocupar lugar.
    const title = await page.getByRole('heading', { level: 1 }).boundingBox();
    expect(title?.width).toBeLessThanOrEqual(1);
  };
  await openFile(page, 'Primera', by('Una banda'));
  await expect(tabs(page)).toContainText('PrimeraUna banda');
  await alone();
  // Al entrar baja hasta su lugar.
  const place = () => tab(page, 'Primera').boundingBox();
  await expect.poll(async () => (await place())?.y).toBe(0);
  const before = await place();

  await openFile(page, 'Segunda', by('Otra banda'));
  await expect(tabs(page)).toContainText('SegundaOtra banda');
  await alone();
  const after = await place();
  expect([after?.x, after?.y]).toEqual([before?.x, before?.y]);

  // Un teléfono acostado no tiene alto de sobra: con una sola, el nombre va en la barra.
  await button(page, 'Cerrar: Primera').click();
  await page.setViewportSize({ width: 740, height: 360 });
  await expect(tabs(page)).toBeHidden();
  await expect(header).toContainText('Segunda', { useInnerText: true });
  await expect(header).toContainText('Otra banda', { useInnerText: true });
});

test('a tab left before it was ready keeps its place', async ({ page }) => {
  await openFile(page, 'Primera');
  for (let i = 0; i < 4; i++) await button(page, 'Compás siguiente').click();
  await expect(button(page, 'Compás 5 de 8')).toBeVisible();
  await openFile(page, 'Segunda');
  // Ida y vuelta sin esperar.
  for (let i = 0; i < 5; i++) await page.keyboard.press('.');
  await expect(tab(page, 'Primera')).toHaveAttribute('aria-current', 'page');
  await ready(page);
  await expect.poll(() => tick(page)).toBe(4 * 3840);
  await expect(button(page, 'Compás 5 de 8')).toBeVisible();
});

test('tabs close from the keyboard and the mouse, and a broken file closes none', async ({
  page,
}) => {
  await openFile(page, 'Primera');
  await openFile(page, 'Segunda');
  await openFile(page, 'Tercera');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'roto.gp5', mimeType: '', buffer: Buffer.from([1, 2, 3, 4, 5]) });
  await expect(page.getByRole('alert')).toContainText('Guitar Pro');
  await expect(tabs(page).getByRole('listitem')).toHaveCount(3);
  await expect(tab(page, 'Tercera')).toHaveAttribute('aria-current', 'page');

  await button(page, 'Cerrar: Primera').click();
  await expect(tabs(page).getByRole('listitem')).toHaveCount(2);
  await expect(page.getByRole('heading', { name: 'Tercera' })).toBeVisible();
  // Abrir otra vez la misma canción va a su pestaña.
  await openFile(page, 'Segunda');
  await expect(tabs(page).getByRole('listitem')).toHaveCount(2);
  await page.keyboard.press('Shift+W');
  await expect(page.getByRole('heading', { name: 'Tercera' })).toBeVisible();
  await expect(tabs(page).getByRole('button')).toHaveCount(1);
  await page.keyboard.press('Shift+W');
  await expect(page.getByRole('heading', { name: 'Tercera' })).toBeVisible();
});

test('the marked bars open in their own tab and nothing leaves them', async ({ page }) => {
  await openFile(page, 'Primera');
  await setField(page, 'Velocidad en porcentaje', 200);
  const inside = await pointAt(page, 4);
  await loop(page, 3, 6);
  await page.mouse.click(inside.x, inside.y, { button: 'right' });
  const menu = page.getByRole('menu', { name: 'Compases 3 a 6' });
  await expect(menu).toBeVisible();
  // El clic derecho no quitó la selección.
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'true');
  await expect(item(page, 'Repetir selección')).toBeDisabled();
  await item(page, 'Abrir selección en otra pestaña').click();
  await expect(menu).toBeHidden();

  await expect(tab(page, 'Primera (3-6)')).toHaveAttribute('aria-current', 'page');
  await expect(tabs(page)).toContainText('(3-6)');
  await ready(page);
  await expect(button(page, 'Compás 1 de 4')).toBeVisible();
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'false');
  await expect(speed(page)).toHaveValue('200');
  await button(page, 'Ir al último compás').click();
  await expect(button(page, 'Compás 4 de 4')).toBeVisible();
  // Suena hasta el final del tramo y se detiene sola.
  await page.keyboard.press('Space');
  await expect(button(page, 'Pausar')).toBeVisible();
  await expect(button(page, 'Reproducir')).toBeVisible({ timeout: 6000 });
  expect(await tick(page)).toBeLessThanOrEqual(4 * 3840);

  await setField(page, 'Velocidad en porcentaje', 50);
  await tab(page, 'Primera').click();
  await ready(page);
  await expect(speed(page)).toHaveValue('200');
  await expect(field(page, 'Primer compás del bucle')).toHaveValue('3');
  await button(page, 'Cerrar: Primera').click();
  await ready(page);
  await expect(tabs(page)).toContainText('(3-6)');
  await expect(speed(page)).toHaveValue('50');

  // Un fragmento del fragmento sigue contando desde la canción.
  await loop(page, 2, 3);
  await button(page, 'Opciones de la selección').click();
  await item(page, 'Abrir selección en otra pestaña').click();
  await expect(tab(page, 'Primera (4-5)')).toHaveAttribute('aria-current', 'page');
  await expect(button(page, 'Compás 1 de 2')).toBeVisible();
});

test('the bar menu works on a bar outside the selection and from the keyboard', async ({
  page,
}) => {
  await openFile(page, 'Primera');
  const outside = await pointAt(page, 2);
  await loop(page, 3, 4);
  await page.mouse.click(outside.x, outside.y, { button: 'right' });
  await expect(page.getByRole('menu', { name: 'Compás 2' })).toBeVisible();
  await expect(item(page, 'Quitar selección')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(field(page, 'Primer compás del bucle')).toHaveValue('3');

  await page.mouse.click(outside.x, outside.y, { button: 'right' });
  await item(page, 'Repetir selección').click();
  await expect(field(page, 'Primer compás del bucle')).toHaveValue('2');
  await expect(field(page, 'Último compás del bucle')).toHaveValue('2');

  const more = button(page, 'Opciones de la selección');
  await more.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Copiar compás' })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(item(page, 'Quitar selección')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(more).toBeFocused();
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'false');

  await more.click();
  await expect(page.getByRole('menuitem', { name: 'Copiar compás' })).toBeFocused();
  await page.mouse.click(outside.x, outside.y);
  await expect(page.getByRole('menu')).toBeHidden();
});

test('a silent tab stays silent after coming back', async ({ page }) => {
  await openFile(page, 'Primera');
  await page.keyboard.press('s');
  await openFile(page, 'Segunda');
  await tab(page, 'Primera').click();
  await ready(page);
  await expect(button(page, 'Solo: Guitarra')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Solo: Bajo')).toHaveAttribute('aria-pressed', 'false');
});

test('every practice control fits in the narrowest single row', async ({ page }) => {
  await openFile(page, 'Primera');
  for (const width of [1360, 1440]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(async () => {
      const box = await button(page, 'Bucle').boundingBox();
      expect(box?.x).toBeGreaterThan(8);
    }).toPass({ timeout: 3000 });
    await expect(field(page, 'Vueltas por subida')).toBeInViewport({ ratio: 1 });
  }
});

test('the practice bar is even around play and stop', async ({ page }) => {
  await openFile(page, 'Primera');
  const box = async (role: 'button' | 'group', name: string) => {
    const found = await page.getByRole(role, { name, exact: true }).boundingBox();
    if (!found) throw new Error(name);
    return { left: found.x, right: found.x + found.width };
  };
  for (const width of [1920, 1440, 1360, 1200, 1000]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(async () => {
      const pair =
        (await box('button', 'Reproducir')).left + (await box('button', 'Detener')).right;
      expect(Math.abs(pair - width)).toBeLessThan(2);
      const loop = await box('group', 'Bucle');
      const trainer = await box('group', 'Entrenador de velocidad');
      expect(loop.left).toBeGreaterThanOrEqual(19);
      // En una fila, a cada lado sobra lo mismo; en dos, el entrenador va al medio.
      if (width > 1332) expect(Math.abs(loop.left - (width - trainer.right))).toBeLessThan(2);
      else expect(Math.abs(trainer.left + trainer.right - width)).toBeLessThan(2);
    }).toPass({ timeout: 3000 });
  }
});

test.describe('on a phone', () => {
  test.use({ isMobile: onChromium, hasTouch: true });
  for (const [width, height] of [
    [360, 640],
    [568, 320],
  ] as const)
    test(`tabs and the bar menu fit in ${width} × ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await openFile(page, 'Primera');
      await button(page, 'Bucle').tap();
      await button(page, 'Opciones de la selección').tap();
      await item(page, 'Abrir selección en otra pestaña').tap();
      await expect(tab(page, 'Primera (1)')).toBeInViewport();
      await expect(button(page, 'Compás 1 de 1')).toBeVisible();
      for (const name of ['Reproducir', 'Subir velocidad 5 %', 'Bucle'])
        await expect(button(page, name)).toBeInViewport({ ratio: 1 });
      const extra = await page.evaluate(() => {
        const { scrollWidth, scrollHeight } = document.documentElement;
        return [scrollWidth - innerWidth, scrollHeight - innerHeight];
      });
      expect(extra).toEqual([0, 0]);
      expect((await page.locator('.viewport').boundingBox())?.height).toBeGreaterThan(90);
      await expect(button(page, 'Cerrar: Primera (1)')).toBeInViewport({ ratio: 1 });
      await button(page, 'Cerrar: Primera (1)').tap();
      await expect(button(page, 'Compás 1 de 8')).toBeVisible();
    });
});
