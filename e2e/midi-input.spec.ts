import { readFileSync } from 'node:fs';
// biome-ignore lint/style/noRestrictedImports: reads the saved file back, outside the app
import { importer, Settings } from '@coderline/alphatab';
import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

/** Un teclado de mentira, que se enchufa y se toca desde la prueba. */
async function fakeKeyboard(page: Page) {
  await page.addInitScript(() => {
    const inputs = new Map();
    const access = { inputs, outputs: new Map(), onstatechange: null as null | (() => void) };
    const add = (name: string) =>
      inputs.set(name, { name, state: 'connected', onmidimessage: null, close: async () => {} });
    add('Midi Through Port-0');
    Object.assign(window, {
      plug(name: string) {
        add(name);
        access.onstatechange?.();
      },
      send(data: number[]) {
        for (const input of inputs.values()) input.onmidimessage?.({ data: new Uint8Array(data) });
      },
    });
    Object.defineProperty(navigator, 'requestMIDIAccess', { value: async () => access });
    const query = navigator.permissions.query.bind(navigator.permissions);
    navigator.permissions.query = async (what) =>
      (what.name as string) === 'midi' ? ({ state: 'granted' } as PermissionStatus) : query(what);
  });
}
const plug = (page: Page, name: string) =>
  page.evaluate((n) => (window as unknown as { plug(n: string): void }).plug(n), name);
/** Aprieta las teclas de a una y después las suelta. */
const play = (page: Page, ...midis: number[]) =>
  page.evaluate((keys) => {
    const { send } = window as unknown as { send(data: number[]): void };
    for (const key of keys) send([0x90, key, 90]);
    for (const key of keys) send([0x90, key, 0]);
  }, midis);

async function open(page: Page, song: string) {
  await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 's.alphatex', mimeType: 'text/plain', buffer: Buffer.from(song) });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}
async function saved(page: Page): Promise<string[]> {
  const file = page.waitForEvent('download');
  await page.keyboard.press('Control+s');
  const bytes = new Uint8Array(readFileSync(await (await file).path()));
  const score = importer.ScoreLoader.loadScoreFromBytes(bytes, new Settings());
  return (score.tracks[0]?.staves[0]?.bars ?? []).map(({ voices }) =>
    (voices[0]?.beats ?? [])
      .map((beat) => `${beat.notes.map((n) => n.realValue).join('+') || 'r'}/${beat.duration}`)
      .join(' '),
  );
}

test('a MIDI keyboard writes notes and chords one beat after another', async ({ page }) => {
  await fakeKeyboard(page);
  await open(page, '\\title "Teclas" . \\staff {score tabs} :4 0.6 0.6 0.6 0.6 | r r r r');
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Teclado' }).click();
  const option = page.getByRole('checkbox', { name: 'Escribir con un teclado MIDI' });
  await option.click();
  await expect(option).toBeChecked();
  await expect(page.getByText('Ninguno conectado.')).toBeVisible();
  await plug(page, 'Mi teclado');
  await expect(page.getByText('Conectado: Mi teclado')).toBeVisible();
  await page.keyboard.press('Escape');

  // Practicando no escribe nada.
  await play(page, 60);
  await page.keyboard.press('Shift+E');
  await expect(button(page, 'Deshacer')).toBeDisabled();
  await expect(page.getByText('Compás 1, tiempo 1')).toBeVisible();
  await play(page, 64);
  // Mi menor. Lo más grave que la sexta cuerda no se escribe.
  await play(page, 52, 20, 55, 59);
  await expect(page.getByText('Compás 1, tiempo 3')).toBeVisible();
  await play(page, 67);
  await play(page, 69);
  await expect(page.getByText('Compás 2, tiempo 1')).toBeVisible();
  await play(page, 71);
  expect(await saved(page)).toEqual(['64/4 52+55+59/4 67/4 69/4', '71/4 r/4 r/4 r/4']);

  // Un acorde es un solo paso.
  for (let i = 0; i < 4; i++) await button(page, 'Deshacer').click();
  expect(await saved(page)).toEqual(['64/4 40/4 40/4 40/4', 'r/4 r/4 r/4 r/4']);

  // En la próxima visita sigue conectado.
  await page.reload();
  await page.getByText('Teclas').first().click();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  await plug(page, 'Mi teclado');
  await page.keyboard.press('Shift+E');
  await expect(page.getByText('Compás 1, tiempo 1')).toBeVisible();
  await play(page, 65);
  await expect(page.getByText('Compás 1, tiempo 2')).toBeVisible();
  expect((await saved(page))[0]).toBe('65/4 40/4 40/4 40/4');
});
