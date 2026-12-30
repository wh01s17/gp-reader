import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const bar = async (page: Page) =>
  Number((await page.getByText(/^Compás \d+ de/).textContent())?.match(/\d+/)?.[0]);
const loopBars = (page: Page) =>
  Promise.all(
    ['Primer', 'Último'].map((n) => page.getByLabel(`${n} compás del bucle`).inputValue()),
  );
const exercise = readFileSync('public/ejercicio.alphatex', 'utf8');

const song = `\\title "Con partes" . \\track "G" \\staff {tabs} \\tuning e4 b3 g3 d3 a2 e2
  \\section "Intro" :1 0.6 | 0.6 | \\section "Verso" \\ro 3.6 | \\rc 2 3.6 | \\section "Coro" 5.6 | 5.6
  \\track "D1" \\instrument percussion :1 36 | 36 | r | 36 | 36 | 36
  \\track "D2" \\instrument percussion :1 38 | 38 | r | 38 | 38 | 38`;

async function open(page: Page, tex = song) {
  await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'mi-tab.alphatex', mimeType: 'text/plain', buffer: Buffer.from(tex) });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

test('sections jump, follow the song and become the loop', async ({ page }) => {
  await open(page);
  const strip = page.getByRole('group', { name: 'Secciones' });
  // El verso se repite: aparece las dos veces que suena.
  await expect(strip.getByRole('button')).toHaveText(['Intro', 'Verso', 'Verso', 'Coro']);
  const verse = strip.getByRole('button', { name: 'Verso' }).first();
  await verse.click();
  await expect.poll(() => bar(page)).toBe(3);
  await expect(verse).toHaveAttribute('aria-current', 'true');
  expect(await loopBars(page)).toEqual(['3', '4']);
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'false');

  await page.keyboard.press('l');
  await page.keyboard.press('Alt+Shift+ArrowRight');
  await expect.poll(() => bar(page)).toBe(5);
  expect(await loopBars(page)).toEqual(['5', '6']);
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Alt+Shift+ArrowLeft');
  await expect.poll(() => bar(page)).toBe(3);

  await open(page, exercise);
  await expect(strip).toHaveCount(0);
});

test('the map shows when each track plays and moves to that spot', async ({ page }) => {
  await open(page);
  await page.keyboard.press('g');
  const map = page.getByTestId('map');
  const box = await map.boundingBox();
  if (!box) throw new Error('no map');
  // Ocho compases sonando (el verso va dos veces) y tres pistas: el sexto, en la segunda batería.
  await map.click({ position: { x: box.width * (5.5 / 8), y: box.height * 0.85 } });
  await expect.poll(() => bar(page)).toBe(4);
  await expect(page.getByRole('button', { name: /^D2/ })).toHaveAttribute('aria-current', 'true');
  const painted = await map.locator('canvas').evaluate((el) => {
    const canvas = el as HTMLCanvasElement;
    const context = canvas.getContext('2d');
    return [2.5, 3.5].map(
      (at) =>
        context?.getImageData((canvas.width * at) / 8, canvas.height * 0.5, 1, 1).data[3] ?? 0,
    );
  });
  expect(painted[0]).toBe(0);
  expect(painted[1]).toBeGreaterThan(0);
});

test('keys reach the ends, the other tracks and the help', async ({ page }) => {
  await open(page);
  await page.keyboard.press('End');
  await expect.poll(() => bar(page)).toBe(6);
  await page.keyboard.press('Home');
  await expect.poll(() => bar(page)).toBe(1);
  await page.keyboard.press('Control+ArrowDown');
  await expect(page.getByRole('button', { name: /^D1/ })).toHaveAttribute('aria-current', 'true');

  await page.keyboard.press('?');
  const help = page.getByRole('dialog', { name: 'Atajos de teclado' });
  await expect(help).toBeVisible();
  // Con la ayuda abierta las teclas no tocan la canción.
  await page.keyboard.press('l');
  await page.keyboard.press('Escape');
  await expect(help).toBeHidden();
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'false');
});

async function save(page: Page, item: RegExp) {
  await button(page, 'Más opciones').click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: item }).click();
  const file = await download;
  return { name: file.suggestedFilename(), data: readFileSync(await file.path()) };
}

test('exports the loop as audio with the current mix', async ({ page }) => {
  await open(page, exercise);
  await button(page, 'Bucle').click();
  const seconds = (wav: Buffer) => wav.readUInt32LE(40) / 176400;
  const peak = (wav: Buffer) => {
    let max = 0;
    for (let i = 44; i + 1 < wav.length; i += 2) max = Math.max(max, Math.abs(wav.readInt16LE(i)));
    return max / 32767;
  };
  const both = await save(page, /^Exportar audio del bucle/);
  expect(both.name).toBe('Ejercicio en Mi menor (1-1).wav');
  expect(both.data.toString('latin1', 0, 4)).toBe('RIFF');
  expect(both.data.length).toBe(44 + both.data.readUInt32LE(40));
  // Un compás de 4/4 a 100 BPM dura 2,4 s, más la cola de las notas.
  expect(seconds(both.data)).toBeGreaterThan(2.3);
  expect(seconds(both.data)).toBeLessThan(6);
  expect(peak(both.data)).toBeGreaterThan(0.05);

  // Suena con el instrumento elegido, y al volver al de la canción sale igual que antes.
  const choose = async (from: string, to: string | RegExp) => {
    await button(page, `Instrumento de Guitarra: ${from}, E A D G B E`).click();
    await page.getByRole('radio', { name: to }).check();
    await page.keyboard.press('Escape');
  };
  await choose('Guitarra saturada', 'Flauta dulce');
  const flute = await save(page, /^Exportar audio/);
  expect(flute.data.equals(both.data)).toBe(false);
  await choose('Flauta dulce', /el de la canción/);
  expect((await save(page, /^Exportar audio/)).data.equals(both.data)).toBe(true);

  await button(page, 'Silenciar: Guitarra').click();
  await button(page, 'Silenciar: Bajo').click();
  expect(peak((await save(page, /^Exportar audio/)).data)).toBeLessThan(0.001);
});

test('exports a valid MIDI even with several drum tracks', async ({ page }) => {
  await open(page);
  const { name, data } = await save(page, /^Exportar MIDI/);
  expect(name).toBe('Con partes.mid');
  expect(data.toString('latin1', 0, 4)).toBe('MThd');
  // Cada bloque empieza donde el anterior dice terminar: un canal fuera de rango lo rompería.
  let offset = 14;
  let tracks = 0;
  while (offset < data.length) {
    expect(data.toString('latin1', offset, offset + 4)).toBe('MTrk');
    offset += 8 + data.readUInt32BE(offset + 4);
    tracks += 1;
  }
  expect(offset).toBe(data.length);
  expect(tracks).toBe(data.readUInt16BE(10));
  // Golpes de batería, solo en el canal 10 (9 contando desde 0).
  expect(data.includes(Buffer.from([0x99, 36]))).toBe(true);
  expect(data.includes(Buffer.from([0x99, 38]))).toBe(true);

  // Exportar no vuelve a juntar las baterías.
  await button(page, 'Silenciar: D1').click();
  await expect(button(page, 'Silenciar: D2')).toHaveAttribute('aria-pressed', 'false');
});

test('prints dark on white with the title', async ({ page, context }) => {
  await context.addInitScript(() => {
    window.print = () => {
      document.body.dataset.printed = 'yes';
    };
  });
  await open(page, exercise);
  const popup = page.waitForEvent('popup');
  await page.keyboard.press('Control+p');
  const paper = await popup;
  await expect(paper.locator('svg').first()).toBeVisible({ timeout: 10_000 });
  await expect(paper.getByText('Ejercicio en Mi menor')).toBeVisible();
  const fills = await paper
    .locator('svg text')
    .evaluateAll((all) => [...new Set(all.map((el) => getComputedStyle(el).fill))]);
  expect(fills).not.toContain('rgb(192, 202, 245)');
});
