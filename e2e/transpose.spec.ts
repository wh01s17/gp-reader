import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

const strings = '\\staff {tabs} \\tuning e4 b3 g3 d3 a2 e2 \\instrument 73';
const song = `\\title "Tono" . \\track "A" ${strings} :1 0.1 | 0.1
  \\track "Bat" \\instrument percussion :4 36 38 36 38 | 36 38 36 38`;

async function open(page: Page, text = song) {
  await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'tono.alphatex', mimeType: 'text/plain', buffer: Buffer.from(text) });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

async function wav(page: Page): Promise<Buffer> {
  await button(page, 'Más opciones').click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /^Exportar audio/ }).click();
  return readFileSync(await (await download).path());
}

/** Altura de una nota sostenida: el retardo con que la onda se parece más a sí misma. */
function pitch(data: Buffer): number {
  const from = 44 + 44100 * 4;
  const at = (i: number) => data.readInt16LE(from + i * 4);
  const score = (lag: number) => {
    let sum = 0;
    for (let i = 0; i < 6000; i++) sum += at(i) * at(i + lag);
    return sum;
  };
  let best = 60;
  for (let lag = 60; lag < 190; lag++) if (score(lag) > score(best)) best = lag;
  return 44100 / best;
}
const semitones = (a: number, b: number) => 12 * Math.log2(b / a);

test('the song sounds two semitones higher, drums stay, and zero gives it back', async ({
  page,
}) => {
  await open(page);
  await button(page, 'Solo: A').click();
  const written = await wav(page);
  const up = button(page, 'Subir un semitono la canción');
  await up.click();
  await up.click();
  expect(semitones(pitch(written), pitch(await wav(page)))).toBeCloseTo(2, 0);
  // El mástil conserva el traste y dice lo que se oye.
  await expect(page.getByTestId('neck-note')).toHaveText('F#');
  await expect(page.getByRole('img', { name: 'Mástil: cuerda 1, traste 0' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Afinación de A: .*tono \+2$/ })).toBeVisible();

  await button(page, 'Tono de la canción: +2, volver a 0').click();
  expect((await wav(page)).equals(written)).toBe(true);
  await expect(page.getByTestId('neck-note')).toHaveText('E');

  await button(page, 'Solo: A').click();
  await button(page, 'Solo: Bat').click();
  const drums = await wav(page);
  await up.click();
  expect((await wav(page)).equals(drums)).toBe(true);
});

test('a track moves on its own on top of the song, and it is remembered', async ({ page }) => {
  const two = `\\track "A" ${strings} :1 0.1 \\track "B" ${strings} :1 0.1`;
  const tone = (name: string, text: string) =>
    page.getByRole('button', { name: new RegExp(`^Afinación de ${name}:.*tono ${text}$`) });
  await open(page, two);
  await page.getByRole('button', { name: /^Afinación de A:/ }).click();
  await button(page, 'Bajar un semitono A').click();
  await page.keyboard.press('Escape');
  await button(page, 'Bajar un semitono la canción').click();
  await expect(tone('A', '−2')).toBeVisible();
  await button(page, 'B').click();
  await expect(tone('B', '−1')).toBeVisible();
  await open(page, two);
  await button(page, 'A').click();
  await expect(tone('A', '−2')).toBeVisible();
  await button(page, 'B').click();
  await expect(tone('B', '−1')).toBeVisible();
  await expect(page.getByTestId('neck-note')).toHaveText('D#');
  await button(page, 'A').click();
  await expect(page.getByTestId('neck-note')).toHaveText('D');
});

test('changing it while playing changes the note that sounds and leaves none stuck', async ({
  page,
}) => {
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
  const heard = () =>
    page.evaluate(() => {
      const [tap] = (window as unknown as { taps: AnalyserNode[] }).taps;
      if (!tap) return { peak: 0, hz: 0 };
      const wave = new Float32Array(tap.fftSize);
      tap.getFloatTimeDomainData(wave);
      const bins = new Float32Array(tap.frequencyBinCount);
      tap.getFloatFrequencyData(bins);
      const step = tap.context.sampleRate / tap.fftSize;
      const top = Math.round(480 / step);
      let best = Math.round(250 / step);
      for (let i = best; i < top; i++) if ((bins[i] ?? 0) > (bins[best] ?? 0)) best = i;
      return { peak: Math.max(...wave.map(Math.abs)), hz: best * step };
    });
  await open(page, `\\tempo 40 . \\track "A" ${strings} :1 0.1 | r`);
  await button(page, 'Reproducir').click();
  await expect.poll(async () => Math.round((await heard()).hz / 10)).toBe(33);
  await button(page, 'Subir un semitono la canción').click();
  await button(page, 'Subir un semitono la canción').click();
  await expect.poll(async () => Math.round((await heard()).hz / 10)).toBe(37);
  // En el segundo compás solo hay silencio, y sigue sonando el tiempo.
  await expect.poll(async () => (await heard()).peak, { timeout: 9000 }).toBeLessThan(0.002);
  await expect(button(page, 'Pausar')).toBeVisible();
});
