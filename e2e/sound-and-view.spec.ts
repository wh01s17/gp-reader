import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';

const exercise = readFileSync('public/ejercicio.alphatex');

/** Escucha lo que la aplicación manda a los parlantes. */
async function tapAudio(page: Page) {
  await page.addInitScript(() => {
    const taps: AnalyserNode[] = [];
    Object.assign(window, { taps });
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] instanceof AudioDestinationNode) {
        const tap = this.context.createAnalyser();
        tap.fftSize = 32768;
        taps.push(tap);
        (connect as (node: AudioNode) => AudioNode).call(this, tap);
      }
      return (connect as (...a: unknown[]) => AudioNode).apply(this, args);
    } as typeof connect;
  });
}

/** Pico de los últimos 0,7 s: el clic del metrónomo es tan corto que un promedio lo esconde. */
const loudness = (page: Page) =>
  page.evaluate(() => {
    const { taps } = window as unknown as { taps: AnalyserNode[] };
    return Math.max(
      0,
      ...taps.map((tap) => {
        const samples = new Float32Array(tap.fftSize);
        tap.getFloatTimeDomainData(samples);
        return samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0);
      }),
    );
  });

async function settled(page: Page) {
  // Las notas que ya sonaban tardan en apagarse.
  await page.waitForTimeout(2200);
  return loudness(page);
}

async function open(page: Page) {
  await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'mi-tab.alphatex', mimeType: 'text/plain', buffer: exercise });
  await expect(page.getByRole('button', { name: 'Reproducir', exact: true })).toBeEnabled({
    timeout: 15_000,
  });
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('mute, solo and volume change what is heard', async ({ page }) => {
  await tapAudio(page);
  await open(page);
  await button(page, 'Bucle').click();
  await button(page, 'Reproducir').click();
  const full = await settled(page);
  expect(full).toBeGreaterThan(0.02);

  await button(page, 'Silenciar: Guitarra').click();
  await button(page, 'Silenciar: Bajo').click();
  expect(await settled(page)).toBeLessThan(full / 100);

  await button(page, 'Silenciar: Guitarra').click();
  await button(page, 'Silenciar: Bajo').click();
  await button(page, 'Solo: Guitarra').click();
  expect(await settled(page)).toBeGreaterThan(0.02);
  // Con la guitarra sola y en cero no debe quedar nada: el bajo no suena.
  await page.getByRole('slider', { name: 'Volumen: Guitarra' }).fill('0');
  expect(await settled(page)).toBeLessThan(full / 100);
});

test('a song sounds as loud as other music and a crowded one does not clip', async ({ page }) => {
  await tapAudio(page);
  await open(page);
  await button(page, 'Bucle').click();
  await button(page, 'Reproducir').click();
  // Tal como sale de alphaTab, el ejercicio no pasa de 0,1.
  expect(await settled(page)).toBeGreaterThan(0.3);

  const riff = Array(8).fill(':8 (0.6 2.5 2.4) 0.6 0.6 (3.6 5.5 5.4) 0.6 0.6 (5.6 7.5 7.4) 0.6');
  const tracks = Array.from(
    { length: 10 },
    (_, i) => `\\track "G${i}" \\instrument DistortionGuitar \\staff {tabs} ${riff.join(' | ')}`,
  );
  await page.getByTestId('file').setInputFiles({
    name: 'muchas.alphatex',
    mimeType: 'text/plain',
    buffer: Buffer.from(`\\title "Muchas" . ${tracks.join('\n')}`),
  });
  await expect(page.getByRole('button', { name: /^G9/ })).toBeVisible();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  await button(page, 'Reproducir').click();
  const crowded = await settled(page);
  expect(crowded).toBeGreaterThan(0.4);
  expect(crowded).toBeLessThanOrEqual(1);
});

/** Parte de la energía sobre 1 kHz: distingue un bajo de un instrumento brillante. */
const brightness = (page: Page) =>
  page.evaluate(() => {
    const { taps } = window as unknown as { taps: AnalyserNode[] };
    let high = 0;
    let all = 0;
    for (const tap of taps) {
      const bins = new Float32Array(tap.frequencyBinCount);
      tap.getFloatFrequencyData(bins);
      const width = tap.context.sampleRate / tap.fftSize;
      bins.forEach((decibels, i) => {
        const power = 10 ** (decibels / 10);
        all += power;
        if (i * width > 1000) high += power;
      });
    }
    return high / all;
  });

const instrument = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test('a track can play with another instrument, live and after reloading', async ({ page }) => {
  await tapAudio(page);
  await open(page);
  await button(page, 'Bucle').click();
  await button(page, 'Solo: Bajo').click();
  await button(page, 'Reproducir').click();
  await settled(page);
  const bass = await brightness(page);

  await button(page, 'Bajo').click();
  await instrument(page, 'Instrumento de Bajo: Bajo con dedos').click();
  await expect(
    page.getByRole('radio', { name: 'Bajo con dedos (el de la canción)' }),
  ).toBeChecked();
  // Sin tilde también se encuentra, y buscar no dispara los atajos.
  await page.keyboard.type('clavecin');
  await expect(page.getByRole('radio')).toHaveCount(1);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await expect(instrument(page, 'Instrumento de Bajo: Clavecín')).toBeVisible();
  await expect(button(page, 'Pausar')).toBeVisible();
  await expect.poll(() => brightness(page), { timeout: 8000 }).toBeGreaterThan(bass * 4);

  await open(page);
  await instrument(page, 'Instrumento de Bajo: Clavecín').click();
  await expect(page.getByRole('radio', { name: 'Clavecín' })).toBeChecked();
  await page.getByRole('radio', { name: 'Bajo con dedos (el de la canción)' }).check();
  await page.keyboard.press('Escape');
  await expect(instrument(page, 'Instrumento de Bajo: Bajo con dedos')).toBeVisible();
  await button(page, 'Guitarra').click();
  await expect(instrument(page, 'Instrumento de Guitarra: Guitarra saturada')).toBeVisible();
});

test('the metronome sounds on its own and the count-in delays the start', async ({ page }) => {
  await tapAudio(page);
  await open(page);
  await button(page, 'Silenciar: Guitarra').click();
  await button(page, 'Silenciar: Bajo').click();
  await page.keyboard.press('n');
  await expect(button(page, 'Metrónomo')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Bucle').click();
  await button(page, 'Reproducir').click();
  expect(await settled(page)).toBeGreaterThan(0.02);

  await button(page, 'Pausar').click();
  await button(page, 'Bucle').click();
  await page.keyboard.press('Home');
  await page.keyboard.press('c');
  await page.keyboard.press('Space');
  // Un compás de 4/4 a 100 BPM dura 2,4 s.
  await page.waitForTimeout(1500);
  expect(await loudness(page)).toBeGreaterThan(0.02);
  await expect(page.getByText(/^Compás 1 de/)).toBeVisible();
  expect(Number(await page.getByTestId('time').getAttribute('data-tick'))).toBeLessThan(200);
  await expect(page.getByText(/^Compás 2 de/)).toBeVisible({ timeout: 6000 });
});

test('the song has its own volume, apart from the metronome', async ({ page }) => {
  await tapAudio(page);
  await open(page);
  const song = page.getByRole('slider', { name: 'Volumen de la canción, sin el metrónomo' });
  await button(page, 'Bucle').click();
  await button(page, 'Reproducir').click();
  const full = await settled(page);
  await song.fill('0');
  expect(await settled(page)).toBeLessThan(full / 100);
  // Mover una pista respeta el volumen de la canción.
  await page.getByRole('slider', { name: 'Volumen: Bajo' }).fill('90');
  expect(await settled(page)).toBeLessThan(full / 100);
  await page.keyboard.press('n');
  expect(await settled(page)).toBeGreaterThan(0.02);

  // Vale también al abrir otra vez, y las pistas conservan su propio volumen.
  await open(page);
  await expect(song).toHaveValue('0');
  await expect(page.getByRole('slider', { name: 'Volumen: Guitarra' })).toHaveValue('100');
  await button(page, 'Metrónomo').click();
  await button(page, 'Reproducir').click();
  expect(await settled(page)).toBeLessThan(full / 100);
  await song.dblclick();
  await expect(song).toHaveValue('100');
  expect(await settled(page)).toBeGreaterThan(full / 4);
});

test('clicking a note while paused plays it', async ({ page }) => {
  await tapAudio(page);
  await open(page);
  const sheet = await page.locator('.at-surface').boundingBox();
  if (!sheet) throw new Error('no sheet');
  await page.mouse.click(sheet.x + sheet.width / 3, sheet.y + 60);
  await expect.poll(() => loudness(page), { timeout: 5000 }).toBeGreaterThan(0.02);
  await expect(button(page, 'Reproducir')).toBeVisible();
});

test('notation, zoom and volumes are kept after reloading', async ({ page }) => {
  await open(page);
  const height = async () => (await page.locator('.at-surface').boundingBox())?.height ?? 0;
  const tabOnly = await height();
  await button(page, 'Partitura').click();
  await expect.poll(height).toBeGreaterThan(tabOnly * 1.4);
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Hoja' }).click();
  await button(page, 'Agrandar la hoja').click();
  await button(page, 'Agrandar la hoja').click();
  await page.keyboard.press('Escape');
  await page.getByRole('slider', { name: 'Volumen: Bajo' }).fill('40');

  await open(page);
  await expect(button(page, 'Partitura')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Tablatura')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Hoja' }).click();
  await expect(page.getByRole('button', { name: /^Tamaño 120/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('slider', { name: 'Volumen: Bajo' })).toHaveValue('40');

  await button(page, 'Partitura').click();
  await button(page, 'Tablatura').click();
  await expect(button(page, 'Partitura')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Tablatura')).toHaveAttribute('aria-pressed', 'false');
});

test('a theme colors the page and the sheet, and is there from the start', async ({ page }) => {
  await open(page);
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const sheet = () =>
    page
      .locator('.at-surface svg text, .at-surface svg path')
      .evaluateAll((all) => [...new Set(all.map((el) => getComputedStyle(el).fill))].join());
  await button(page, 'Ajustes').click();
  await page.getByRole('radio', { name: 'GitHub claro' }).check();
  await expect.poll(background).toBe('rgb(255, 255, 255)');
  await expect.poll(sheet).toContain('rgb(31, 35, 40)');
  expect(await sheet()).not.toContain('rgb(192, 202, 245)');

  // El inicio ya sale con el tema, sin pasar por el de siempre, y también permite cambiarlo.
  await page.goto('/', { waitUntil: 'commit' });
  await page.waitForFunction(() => document.body);
  expect(await background()).toBe('rgb(255, 255, 255)');
  await button(page, 'Ajustes').click();
  await page.getByRole('radio', { name: 'Dracula' }).check();
  await expect.poll(background).toBe('rgb(40, 42, 54)');
});

test('scrolling by hand while playing is respected until asked to follow', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 480 });
  await open(page);
  await button(page, 'Reproducir').click();
  await page.mouse.move(600, 150);
  await page.mouse.wheel(0, 400);
  const follow = button(page, 'Volver al cursor');
  await expect(follow).toBeVisible();
  const scroll = () => page.locator('.viewport').evaluate((el) => el.scrollTop);
  await expect.poll(scroll).toBeGreaterThan(100);
  const before = await scroll();
  await expect(page.getByText(/^Compás 3 de/)).toBeVisible({ timeout: 10_000 });
  expect(await scroll()).toBe(before);
  await follow.click();
  await expect(follow).toBeHidden();
  await expect(page.locator('.at-cursor-bar')).toBeInViewport({ ratio: 0.9 });
});

test('the sheet stays usable in a small window', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 480 });
  await open(page);
  const box = await page.locator('.viewport').boundingBox();
  expect(box?.height).toBeGreaterThan(150);
});

test('panning moves a track to one side and double click restores it', async ({ page }) => {
  await page.addInitScript(() => {
    const sides: AnalyserNode[] = [];
    Object.assign(window, { sides });
    const connect = AudioNode.prototype.connect as (...a: unknown[]) => AudioNode;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] instanceof AudioDestinationNode && !sides.length) {
        const splitter = this.context.createChannelSplitter(2);
        connect.call(this, splitter);
        for (const channel of [0, 1]) {
          const side = this.context.createAnalyser();
          side.fftSize = 32768;
          connect.call(splitter, side, channel);
          sides.push(side);
        }
      }
      return connect.apply(this, args);
    } as typeof AudioNode.prototype.connect;
  });
  await open(page);
  await button(page, 'Solo: Guitarra').click();
  const pan = page.getByRole('slider', { name: 'Paneo: Guitarra' });
  await pan.fill('0');
  await expect(pan).toHaveAttribute('aria-valuetext', '100 % a la izquierda');
  await button(page, 'Bucle').click();
  await button(page, 'Reproducir').click();
  await page.waitForTimeout(2200);
  const [left = 0, right = 0] = await page.evaluate(() =>
    (window as unknown as { sides: AnalyserNode[] }).sides.map((side) => {
      const samples = new Float32Array(side.fftSize);
      side.getFloatTimeDomainData(samples);
      return samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 0);
    }),
  );
  expect(left).toBeGreaterThan(0.02);
  expect(right).toBeLessThan(left / 5);
  await pan.dblclick();
  await expect(pan).toHaveAttribute('aria-valuetext', 'centro');
});
