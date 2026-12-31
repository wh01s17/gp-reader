import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { soundBankFile } from './soundBankFile';
import { tone } from './toneFile';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** Dos pistas de un compás largo: guitarra (25), que trae el banco propio, y bajo (33), que no. */
const SONG = `\\tempo 60 . \\track "Guitarra" \\instrument 25 :1 0.6 | 0.6 | 0.6 | 0.6
  \\track "Bajo" \\instrument 33 \\tuning g2 d2 a1 e1 :1 0.4 | 0.4 | 0.4 | 0.4`;
const HERTZ = 1500;
const bank = (name: string, hertz = HERTZ, presets = [{ program: 25 }] as Presets) => ({
  name: `${name}.sf2`,
  mimeType: 'application/octet-stream',
  buffer: soundBankFile({ name, hertz, presets }),
});
type Presets = Parameters<typeof soundBankFile>[0]['presets'];

async function tapAudio(page: Page) {
  await page.addInitScript(() => {
    const taps: AnalyserNode[] = [];
    Object.assign(window, { taps });
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] instanceof AudioDestinationNode) {
        const tap = this.context.createAnalyser();
        tap.fftSize = 16384;
        tap.smoothingTimeConstant = 0;
        taps.push(tap);
        (connect as (node: AudioNode) => AudioNode).call(this, tap);
      }
      return (connect as (...a: unknown[]) => AudioNode).apply(this, args);
    } as typeof connect;
  });
}
/** La frecuencia que más se oye, o 0 en silencio. */
const loudest = (page: Page) =>
  page.evaluate(() => {
    const tap = (window as unknown as { taps: AnalyserNode[] }).taps.at(-1);
    if (!tap) return 0;
    const bins = new Float32Array(tap.frequencyBinCount);
    tap.getFloatFrequencyData(bins);
    const top = bins.reduce((best, value, i) => (value > (bins[best] ?? 0) ? i : best), 0);
    return (bins[top] ?? -200) < -70 ? 0 : (top * tap.context.sampleRate) / tap.fftSize;
  });
const expectTone = (page: Page, hertz: number) =>
  expect
    .poll(async () => Math.abs((await loudest(page)) - hertz) < 12, { timeout: 8000 })
    .toBe(true);
const expectOther = (page: Page, hertz: number) =>
  expect
    .poll(
      async () => {
        const heard = await loudest(page);
        return heard > 0 && Math.abs(heard - hertz) > 100;
      },
      { timeout: 8000 },
    )
    .toBe(true);

async function open(page: Page, song = SONG) {
  await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'dos.alphatex', mimeType: 'text/plain', buffer: Buffer.from(song) });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}
async function sounds(page: Page) {
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Sonidos' }).click();
}
async function choose(
  page: Page,
  file: Parameters<ReturnType<Page['getByTestId']>['setInputFiles']>[0],
) {
  // El anterior puede estar guardándose.
  await expect(button(page, 'Cargar un SoundFont')).toBeEnabled();
  await page.getByTestId('bank-file').setInputFiles(file);
}
const inUse = (page: Page) => page.getByTestId('bank');

test('plays with an own bank, keeps it, and goes back to the included one', async ({ page }) => {
  await tapAudio(page);
  await open(page);
  await button(page, 'Bucle').click();
  await button(page, 'Silenciar: Bajo').click();
  await button(page, 'Reproducir').click();
  await expectOther(page, HERTZ);

  // Se cambia mientras suena, y sigue sonando.
  await sounds(page);
  await expect(inUse(page)).toHaveText('GeneralUser GS (incluido)');
  await choose(page, bank('Tono'));
  await expect(inUse(page)).toHaveText('Tono');
  await expectTone(page, HERTZ);

  // Otro reemplaza al anterior; uno que no sirve no cambia nada.
  await choose(page, bank('Agudo', 2200));
  await expect(inUse(page)).toHaveText('Agudo');
  await expectTone(page, 2200);
  await choose(page, {
    name: 'roto.sf2',
    mimeType: '',
    buffer: bank('Roto').buffer.subarray(0, 4000),
  });
  await expect(page.getByText('Este banco está dañado o incompleto.')).toBeVisible();
  await expect(inUse(page)).toHaveText('Agudo');
  await expectTone(page, 2200);
  await page.keyboard.press('Escape');

  // Lo que el banco no trae suena con el incluido.
  await button(page, 'Silenciar: Bajo').click();
  await button(page, 'Silenciar: Guitarra').click();
  await expectOther(page, 2200);

  await open(page);
  await sounds(page);
  await expect(inUse(page)).toHaveText('Agudo');
  await button(page, 'Volver al incluido').click();
  await expect(inUse(page)).toHaveText('GeneralUser GS (incluido)');
  await page.keyboard.press('Escape');
  await button(page, 'Silenciar: Bajo').click();
  await button(page, 'Reproducir').click();
  await expectOther(page, 2200);
  await page.reload();
  await open(page);
  await sounds(page);
  await expect(inUse(page)).toHaveText('GeneralUser GS (incluido)');
});

/** Cuánto hay de una frecuencia en el audio, de 0 a 1. */
function share(wav: Buffer, hertz: number): number {
  const rate = wav.readUInt32LE(24);
  // Medio segundo, pasado el ataque; un canal de los dos.
  const samples = Array.from({ length: rate / 2 }, (_, i) =>
    wav.readInt16LE(44 + (rate / 2 + i) * 4),
  );
  let [real, imaginary, power] = [0, 0, 0];
  samples.forEach((sample, i) => {
    const angle = (2 * Math.PI * hertz * i) / rate;
    real += sample * Math.cos(angle);
    imaginary += sample * Math.sin(angle);
    power += sample * sample;
  });
  return (2 * (real ** 2 + imaginary ** 2)) / (samples.length * power);
}

test('exports the audio with the own bank', async ({ page }) => {
  await open(page);
  await button(page, 'Silenciar: Bajo').click();
  const exported = async () => {
    await button(page, 'Archivo').click();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: /^Exportar audio/ }).click();
    return readFileSync(await (await download).path());
  };
  expect(share(await exported(), HERTZ)).toBeLessThan(0.1);
  await sounds(page);
  await choose(page, bank('Tono'));
  await expect(inUse(page)).toHaveText('Tono');
  await page.keyboard.press('Escape');
  expect(share(await exported(), HERTZ)).toBeGreaterThan(0.9);
});

test('takes compressed banks, and warns when the click is missing', async ({ page }) => {
  await tapAudio(page);
  await open(page);
  await sounds(page);
  await choose(page, bank('Tambores', HERTZ, [{ program: 0, bank: 128, keys: [35, 81] }]));
  await expect(page.getByText('no trae el clic del metrónomo')).toBeVisible();
  await page.keyboard.press('Escape');
  await button(page, 'Bucle').click();
  await button(page, 'Silenciar: Guitarra').click();
  await button(page, 'Silenciar: Bajo').click();
  await button(page, 'Metrónomo').click();
  await button(page, 'Reproducir').click();
  /** Lo más fuerte en algo más de un pulso: el clic es corto y se pierde entre frecuencias. */
  const click = () =>
    page.evaluate(async () => {
      const tap = (window as unknown as { taps: AnalyserNode[] }).taps.at(-1);
      const samples = new Float32Array(tap?.fftSize ?? 0);
      let peak = 0;
      for (let i = 0; i < 12; i++) {
        tap?.getFloatTimeDomainData(samples);
        peak = samples.reduce((top, sample) => Math.max(top, Math.abs(sample)), peak);
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      return peak;
    });
  await page.waitForTimeout(1200);
  expect(await click()).toBeLessThan(0.001);
  await sounds(page);
  await choose(page, 'node_modules/@coderline/alphatab/dist/soundfont/default.sf3');
  await expect(inUse(page)).toContainText('alphaTab GM subset');
  await expect(page.getByText('no trae el clic del metrónomo')).toHaveCount(0);
  await expect.poll(click, { timeout: 8000 }).toBeGreaterThan(0.02);
  await choose(page, {
    name: 'cancion.mid',
    mimeType: '',
    buffer: Buffer.from('MThd no es un banco'),
  });
  await expect(page.getByText('Este archivo no es un SoundFont.')).toBeVisible();
});

test('the own bank keeps sounding along with a recording', async ({ page }) => {
  await tapAudio(page);
  // Con notas cortas: el sintetizador se une a la grabación un instante después y se salta la primera.
  await open(
    page,
    `\\tempo 60 . \\track "Guitarra" \\instrument 25 ${Array(8).fill(':8 0.6 0.6 0.6 0.6 0.6 0.6 0.6 0.6').join(' | ')}`,
  );
  await sounds(page);
  await choose(page, bank('Tono'));
  await expect(inUse(page)).toHaveText('Tono');
  await page.keyboard.press('Escape');
  await page
    .getByTestId('recording-file')
    .setInputFiles({ name: 'Ensayo.wav', mimeType: 'audio/wav', buffer: tone(20) });
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  await button(page, 'Bucle').click();
  await button(page, 'Reproducir').click();
  await expectTone(page, HERTZ);
  await button(page, 'Quitar').click();
  await expectTone(page, HERTZ);
});
