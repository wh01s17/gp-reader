import { readFileSync } from 'node:fs';
import { expect, type Locator, type Page, test } from '@playwright/test';

const exercise = readFileSync('public/ejercicio.alphatex');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const neck = (page: Page) => page.getByRole('img', { name: /^Mástil/ });
const keyboard = (page: Page) => page.getByRole('img', { name: /^Teclado/ });
const notes = (page: Page) => page.getByTestId('neck-note');

async function open(page: Page, tex: string | Buffer = exercise) {
  await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'mi-tab.alphatex', mimeType: 'text/plain', buffer: Buffer.from(tex) });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

test('the neck and the keyboard show the note under the cursor', async ({ page }) => {
  await open(page);
  await expect(neck(page)).toHaveAccessibleName('Mástil: cuerda 6, traste 0');
  await page.keyboard.press('k');
  await expect(keyboard(page)).toHaveAccessibleName('Teclado: E2');
  await page.keyboard.press('ArrowRight');
  await expect(neck(page)).toHaveAccessibleName('Mástil: cuerda 6, traste 3');
  await expect(keyboard(page)).toHaveAccessibleName('Teclado: G2');

  // El acorde final, y luego la misma posición en el bajo.
  await page.keyboard.press('End');
  for (let i = 0; i < 8; i++) await page.keyboard.press('Control+ArrowRight');
  await expect(notes(page)).toHaveCount(3);
  await expect(keyboard(page)).toHaveAccessibleName('Teclado: E2, B2, E3');
  await page.getByRole('button', { name: /^Bajo/ }).click();
  await expect(neck(page)).toHaveAccessibleName('Mástil: cuerda 4, traste 0');
  await expect(keyboard(page)).toHaveAccessibleName('Teclado: E1');

  await page.keyboard.press('f');
  await expect(neck(page)).toHaveCount(0);
});

test('during playback the neck stays in step with the music, even on a muted track', async ({
  page,
}) => {
  await open(page);
  await button(page, 'Silenciar: Guitarra').click();
  // Cada cambio del mástil, con el tick de ese momento.
  await page.evaluate(() => {
    const seen: [number, string][] = [];
    Object.assign(window, { seen });
    const read = () => {
      const circle = document.querySelector('[data-testid=neck-note] circle');
      const tick = Number(document.querySelector('[data-testid=time]')?.getAttribute('data-tick'));
      const at = `${circle?.getAttribute('cx')}/${circle?.getAttribute('cy')}`;
      if (circle && at !== seen.at(-1)?.[1]) seen.push([tick, at]);
      requestAnimationFrame(read);
    };
    read();
  });
  await button(page, 'Reproducir').click();
  await page.waitForTimeout(3500);
  await button(page, 'Pausar').click();
  const seen = await page.evaluate(() => (window as unknown as { seen: [number, string][] }).seen);
  expect(seen.length).toBeGreaterThan(8);
  // Corcheas de 480 ticks: cada nota aparece cerca de su inicio.
  const late = seen.slice(1).map(([tick]) => ((tick + 240) % 480) - 240);
  for (const ticks of late) expect(Math.abs(ticks), late.join(' ')).toBeLessThan(170);
  // La posición informada va hasta 107 ticks atrás: si el mástil la esperara, la mediana sería ~50.
  late.sort((a, b) => a - b);
  expect(late[late.length >> 1], late.join(' ')).toBeLessThan(15);
});

test('a capo shifts the neck and high frets extend it', async ({ page }) => {
  await open(page, '\\title "Cejilla" . \\track "G" \\staff {tabs} \\capo 2 :4 0.1 3.2 26.1 r');
  await expect(neck(page)).toHaveAccessibleName('Mástil: cuerda 1, traste 2');
  await page.keyboard.press('ArrowRight');
  await expect(neck(page)).toHaveAccessibleName('Mástil: cuerda 2, traste 5');
  await page.keyboard.press('ArrowRight');
  await expect(neck(page)).toHaveAccessibleName('Mástil: cuerda 1, traste 28');
  const box = await neck(page).boundingBox();
  const dot = await notes(page).boundingBox();
  if (!box || !dot) throw new Error('nothing drawn');
  expect(dot.x + dot.width).toBeLessThanOrEqual(box.x + box.width + 1);
  await page.keyboard.press('ArrowRight');
  await expect(neck(page)).toHaveAccessibleName('Mástil: silencio');
});

test('the options change the drawing and are remembered', async ({ page }) => {
  await open(page);
  const x = async () => (await notes(page).boundingBox())?.x ?? 0;
  const right = await x();
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Notas' }).click();
  await page.getByRole('radio', { name: 'Y la nota siguiente' }).check();
  await expect(page.locator('.neck .next')).toHaveCount(1);
  await page.getByRole('radio', { name: 'Y el resto del compás' }).check();
  await expect(page.locator('.neck .bar')).toHaveCount(5);
  await page.getByRole('radio', { name: 'Do Re Mi' }).check();
  await expect(notes(page)).toHaveText('Mi');
  await page.getByRole('tab', { name: 'Mástil' }).click();
  await page.getByRole('checkbox', { name: 'Mástil para zurdos' }).check();
  await expect.poll(x).toBeGreaterThan(right + 400);
  // El espacio reproduce aunque el foco venga de una opción pulsada con el ratón.
  await page.keyboard.press('Escape');
  await page.keyboard.press('Space');
  await expect(button(page, 'Pausar')).toBeVisible();

  await open(page);
  await expect(notes(page)).toHaveText('Mi');
  expect(await x()).toBeGreaterThan(right + 400);
  await neck(page).hover({ position: { x: 5, y: 5 } });
  await expect(page.locator('.neck .pointed')).toHaveText('Mi6');
});

test('the neck sits above the sheet and the keyboard below it', async ({ page }) => {
  await open(page);
  await page.keyboard.press('k');
  await expect(keyboard(page)).toBeVisible();
  const [top, sheet, bottom] = await Promise.all(
    [neck(page), page.locator('.viewport'), keyboard(page)].map((part) => part.boundingBox()),
  );
  if (!top || !sheet || !bottom) throw new Error('something is missing');
  expect(top.y + top.height).toBeLessThanOrEqual(sheet.y);
  expect(sheet.y + sheet.height).toBeLessThanOrEqual(bottom.y);
});

test('the neck and the keyboard can trade places', async ({ page }) => {
  await open(page);
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Disposición' }).click();
  // El teclado estaba oculto: elegir dónde va también lo abre.
  await page.getByRole('radio', { name: 'Teclado arriba, mástil abajo' }).check();
  const top = async (part: Locator) => (await part.boundingBox())?.y ?? 0;
  const sheet = page.locator('.viewport');
  await expect.poll(async () => (await top(neck(page))) > (await top(sheet))).toBe(true);
  expect(await top(keyboard(page))).toBeLessThan(await top(sheet));

  // El tirador sigue del lado de la hoja: hacia arriba, el mástil crece.
  await page.keyboard.press('Escape');
  const height = async () => (await neck(page).boundingBox())?.height ?? 0;
  const before = await height();
  await page.getByRole('separator', { name: 'Tamaño del mástil' }).press('ArrowUp');
  await expect.poll(height).toBeGreaterThan(before + 10);

  await open(page);
  expect(await top(neck(page))).toBeGreaterThan(await top(sheet));
});

test('the neck and the keyboard share a row while they fit', async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 800 });
  await open(page);
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Disposición' }).click();
  await page.getByRole('radio', { name: 'En fila abajo' }).check();
  await page.keyboard.press('Escape');
  const box = async (part: Locator) => {
    const found = await part.boundingBox();
    if (!found) throw new Error('not drawn');
    return found;
  };
  await expect.poll(async () => (await box(neck(page))).y).toBe((await box(keyboard(page))).y);
  const left = await box(neck(page));
  expect((await box(keyboard(page))).x).toBeGreaterThan(left.x + left.width);
  expect((await box(page.locator('.viewport'))).y).toBeLessThan(left.y);

  // El divisor reparte el ancho con el ratón o el teclado, y no mueve la canción.
  const spoken = await neck(page).getAttribute('aria-label');
  const divider = page.getByRole('separator', { name: 'Reparto entre el mástil y el teclado' });
  await divider.press('ArrowRight');
  await expect.poll(async () => (await box(neck(page))).width).toBeGreaterThan(left.width + 30);
  await expect(neck(page)).toHaveAttribute('aria-label', spoken ?? '');
  const grip = await box(divider);
  await page.mouse.move(grip.x + 12, grip.y + 60);
  await page.mouse.down();
  await page.mouse.move(grip.x - 900, grip.y + 60, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => Math.round((await box(neck(page))).width)).toBe(580);

  // Sin el teclado, el mástil ocupa la fila; en una ventana angosta, se apilan.
  await page.keyboard.press('k');
  await expect.poll(async () => (await box(neck(page))).width).toBeGreaterThan(1100);
  await page.keyboard.press('k');
  await page.setViewportSize({ width: 1150, height: 800 });
  // Al apilarse se vuelven a crear: por un instante no están.
  await expect(async () => {
    expect((await box(keyboard(page))).y).toBeGreaterThan((await box(neck(page))).y + 100);
  }).toPass({ timeout: 5000 });
});

test('the strings vibrate on any neck, and can be left still', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await open(page);
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Mástil' }).click();
  const strings = page.locator('.neck .string path:first-child');
  const shapes = () => strings.evaluateAll((all) => all.map((path) => path.getAttribute('d')));
  const color = () =>
    notes(page)
      .locator('circle')
      .evaluate((el) => getComputedStyle(el).fill);
  const plain = await color();
  await page.waitForTimeout(1700);
  const rest = await shapes();
  for (const name of ['De colores', 'Acústica']) {
    await page.getByRole('radio', { name }).check();
    await page.keyboard.press('Escape');
    // El primer compás solo usa las cuerdas graves: las agudas no se mueven.
    await page.keyboard.press('ArrowRight');
    await expect.poll(async () => (await shapes())[5]).not.toBe(rest[5]);
    expect((await shapes()).slice(0, 4)).toEqual(rest.slice(0, 4));
    if (name === 'De colores') expect(await color()).not.toBe(plain);
    else expect(await color()).toBe(plain);
    await page.keyboard.press('Home');
    await button(page, 'Ajustes').click();
    await page.waitForTimeout(1700);
  }

  await page.getByRole('checkbox', { name: 'Cuerdas que vibran' }).uncheck();
  await page.keyboard.press('Escape');
  const still = await shapes();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(100);
  expect(await shapes()).toEqual(still);
  expect(errors).toEqual([]);
});

test('the keys go down on any keyboard, and can be left still', async ({ page }) => {
  await open(page);
  await page.keyboard.press('k');
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Teclado' }).click();
  const key = keyboard(page).locator('.current');
  const look = (part: string, name: 'fill' | 'transform') =>
    key.locator(part).evaluate((el, name) => getComputedStyle(el)[name], name);
  const plain = await look('.key', 'fill');
  await page.getByRole('radio', { name: 'De colores' }).check();
  // La sexta cuerda, roja en Tokyo Night, igual que en el mástil.
  await expect.poll(() => look('.key', 'fill')).toBe('rgb(247, 118, 142)');
  await page.getByRole('radio', { name: 'Clavecín' }).check();
  await expect.poll(() => look('.key', 'fill')).toBe(plain);
  await expect.poll(() => look('.cap', 'transform')).toBe('matrix(1, 0, 0, 1, 0, 4)');
  await page.getByRole('checkbox', { name: 'Teclas que se hunden' }).uncheck();
  await expect.poll(() => look('.cap', 'transform')).toBe('none');
});

test('percussion shows its hits instead of the neck and the keyboard', async ({ page }) => {
  await open(page, '\\title "B" . \\track "Bat" \\instrument percussion :4 (36 42) 64 r r');
  const pads = page.getByRole('group', { name: 'Golpes' });
  const lit = pads.locator('.current');
  await expect(lit).toHaveText(['Charles cerrado', 'Bombo']);
  // Una conga no es de la batería: se suma porque la canción la usa.
  await page.keyboard.press('ArrowRight');
  await expect(lit).toHaveText(['Conga grave']);
  await expect(neck(page)).toHaveCount(0);
  await page.keyboard.press('k');
  await expect(pads).toHaveCount(1);
  await page.keyboard.press('f');
  await expect(pads).toHaveCount(1);
  await page.keyboard.press('k');
  await expect(pads).toHaveCount(0);
});

test('dragging the handle resizes the neck', async ({ page }) => {
  await open(page);
  const height = async () => (await neck(page).boundingBox())?.height ?? 0;
  const before = await height();
  const handle = page.getByRole('separator', { name: 'Tamaño del mástil' });
  const box = await handle.boundingBox();
  if (!box) throw new Error('no handle');
  await page.mouse.move(box.x + box.width / 2, box.y + 6);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 66, { steps: 5 });
  await page.mouse.up();
  expect(await height()).toBeGreaterThan(before + 40);
  await handle.dblclick();
  expect(await height()).toBeCloseTo(before, 0);
});

test('in a short window the sheet and the speed come before the neck', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 440 });
  await open(page);
  await expect(neck(page)).toBeHidden();
  await expect(button(page, 'Reproducir')).toBeInViewport({ ratio: 1 });
  // Con su fila de pestañas y la barra en dos filas.
  await page.setViewportSize({ width: 1000, height: 571 });
  await expect(page.getByText('No hay espacio para el mástil')).toBeVisible();
  await page.setViewportSize({ width: 1000, height: 640 });
  await expect(neck(page)).toBeVisible();
  const sheet = await page.locator('.viewport').boundingBox();
  // El mínimo que se le asegura a la hoja: 11rem.
  expect(sheet?.height).toBeGreaterThanOrEqual(165);
  await expect(button(page, 'Reproducir')).toBeInViewport({ ratio: 1 });
});
