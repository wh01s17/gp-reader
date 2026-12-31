import { expect, type Page, test } from '@playwright/test';
import { tone } from './toneFile';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const SONG = `\\title "Grabada" \\tempo 120 . \\track "Guitarra" \\staff {score tabs}
  ${Array(10).fill(':4 5.4 7.4 5.3 7.3').join(' | ')}`;

/** alphaTab reproduce la grabación con un elemento que no está en la página. */
async function watchAudio(page: Page) {
  await page.addInitScript(() => {
    const sounds: HTMLAudioElement[] = [];
    Object.assign(window, { sounds });
    const create = Document.prototype.createElement;
    Document.prototype.createElement = function (this: Document, ...args: [string]) {
      const element = create.apply(this, args);
      if (element instanceof HTMLAudioElement) sounds.push(element);
      return element;
    } as typeof create;
  });
}
const heard = (page: Page) =>
  page.evaluate(() => {
    const { sounds } = window as unknown as { sounds: HTMLAudioElement[] };
    const on = sounds.find((sound) => !sound.paused);
    return on ? { at: on.currentTime, rate: on.playbackRate } : null;
  });

test('a recording is synced by marking its bars, leads the sheet and stays with the song', async ({
  page,
}) => {
  await watchAudio(page);
  await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'g.alphatex', mimeType: 'text/plain', buffer: Buffer.from(SONG) });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });

  // Lo que no es audio se avisa y no cambia nada.
  const recording = page.getByTestId('recording-file');
  await recording.setInputFiles({
    name: 'nota.mp3',
    mimeType: 'audio/mpeg',
    buffer: Buffer.from('no'),
  });
  await expect(page.getByText('El navegador no puede reproducir «nota.mp3»')).toBeVisible();
  await button(page, 'Entendido').click();

  await recording.setInputFiles({ name: 'Ensayo.wav', mimeType: 'audio/wav', buffer: tone(40) });
  const dialog = page.getByRole('dialog', { name: 'Sincronizar la grabación' });
  await expect(dialog).toBeVisible();
  const goTo = (seconds: number) =>
    dialog.locator('audio').evaluate(async (audio: HTMLAudioElement, to) => {
      const arrived = new Promise((resolve) =>
        audio.addEventListener('seeked', resolve, { once: true }),
      );
      audio.currentTime = to;
      await arrived;
    }, seconds);
  // Parte a los 6 segundos y cada compás dura 3, no los 2 que están escritos.
  await goTo(6);
  await dialog.getByRole('button', { name: 'Empieza el compás 1' }).click();
  await goTo(9);
  await dialog.getByRole('button', { name: 'Empieza el compás 2' }).click();
  await expect(dialog.getByRole('status')).toHaveText('2 marcados, el último en 0:09,0');
  await dialog.getByRole('button', { name: 'Guardar sincronía' }).click();
  await expect(dialog).toBeHidden();
  await expect(button(page, 'Cuenta')).toBeDisabled();

  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  await button(page, 'Reproducir').click();
  await expect(page.getByText('80 BPM')).toBeVisible();
  await expect.poll(async () => (await heard(page))?.at ?? 0).toBeGreaterThan(6);
  await expect(page.getByText('Compás 2 de 10')).toBeVisible({ timeout: 8000 });
  expect((await heard(page))?.at).toBeGreaterThan(8.8);
  // La velocidad también vale para la grabación.
  await page.keyboard.press('-');
  await expect.poll(async () => (await heard(page))?.rate).toBeCloseTo(0.95);
  await button(page, 'Pausar').click();

  // Con cambios guardados, sigue en su sitio al volver.
  await page.keyboard.press('Shift+E');
  await page.keyboard.press('9');
  await expect(page.getByText('Cambios guardados')).toBeVisible({ timeout: 8000 });
  await page.reload();
  await page.getByText('Grabada').first().click();
  await expect(button(page, 'Sincronizar')).toBeVisible({ timeout: 15_000 });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  await page.keyboard.press('Home');
  await button(page, 'Reproducir').click();
  await expect.poll(async () => (await heard(page))?.at ?? 0).toBeGreaterThan(5.9);
  await expect(page.getByText('76 BPM')).toBeVisible();

  // Sin ella vuelve el tempo escrito.
  await button(page, 'Quitar').click();
  await expect(button(page, 'Cuenta')).toBeEnabled();
  await expect(page.getByText('114 BPM')).toBeVisible();
  await expect.poll(() => heard(page)).toBeNull();
});
