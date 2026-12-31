import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const note = (page: Page) => page.getByTestId('neck-note');
const tick = (page: Page) => page.getByTestId('time').getAttribute('data-tick').then(Number);

/** La sexta en el primer compás y la primera en el segundo. */
const song = (capo = 0, bars = '12.6 | 0.1') =>
  `\\track "A" \\staff {tabs} \\tuning e4 b3 g3 d3 a2 e2 \\capo ${capo} \\instrument 73 :1 ${bars}`;

async function open(page: Page, tex = song()) {
  await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'cuerdas.alphatex', mimeType: 'text/plain', buffer: Buffer.from(tex) });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

async function choose(page: Page, name: RegExp) {
  await page.getByRole('button', { name: /^Afinación de A/ }).click();
  const list = page.getByLabel('Afinación', { exact: true });
  await list.selectOption(await list.locator('option', { hasText: name }).getAttribute('value'));
  await page.keyboard.press('Escape');
}

async function wav(page: Page): Promise<Buffer> {
  await button(page, 'Más opciones').click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /^Exportar audio/ }).click();
  return readFileSync(await (await download).path());
}

/** Altura en un momento: el retardo con que la onda se parece más a sí misma. */
function pitch(data: Buffer, seconds: number, low: number, high: number): number {
  const from = 44 + Math.round(44100 * seconds) * 4;
  const at = (i: number) => data.readInt16LE(from + i * 4);
  const score = (lag: number) => {
    let sum = 0;
    for (let i = 0; i < 6000; i++) sum += at(i) * at(i + lag);
    return sum;
  };
  let best = Math.round(44100 / high);
  for (let lag = best; lag < 44100 / low; lag++) if (score(lag) > score(best)) best = lag;
  return 44100 / best;
}
const semitones = (a: number, b: number) => 12 * Math.log2(b / a);

test('drop D lowers the sixth string alone, and the file gives it back', async ({ page }) => {
  await open(page);
  await expect(note(page)).toHaveText('E');
  const before = await wav(page);
  await choose(page, /^Drop D/);
  await expect(button(page, 'Afinación de A: D A D G B E')).toBeVisible();
  await expect(note(page)).toHaveText('D');
  await expect(page.getByRole('img', { name: 'Mástil: cuerda 6, traste 12' })).toBeVisible();
  const after = await wav(page);
  const sixth = (data: Buffer) => pitch(data, 0.7, 130, 230);
  const first = (data: Buffer) => pitch(data, 2.7, 260, 420);
  expect(semitones(sixth(before), sixth(after))).toBeCloseTo(-2, 0);
  expect(Math.abs(semitones(first(before), first(after)))).toBeLessThan(0.2);

  // Se recuerda, y se puede volver a la del archivo.
  await open(page);
  await expect(note(page)).toHaveText('D');
  await choose(page, /^La del archivo/);
  await expect(note(page)).toHaveText('E');
  expect((await wav(page)).equals(before)).toBe(true);
});

test('each string moves on its own, over the capo', async ({ page }) => {
  await open(page, song(2, '0.6 | 0.1'));
  await expect(note(page)).toHaveText('F#');
  await page.getByRole('button', { name: /^Afinación de A/ }).click();
  await button(page, 'Bajar la cuerda 6').click();
  await expect(page.getByLabel('Afinación', { exact: true })).toHaveValue('custom');
  await expect(note(page)).toHaveText('F');
  await button(page, 'Cuerda 6: D#2, volver a E2').click();
  await expect(page.getByLabel('Afinación', { exact: true })).toHaveValue('file');
  await expect(note(page)).toHaveText('F#');
});

test('changing it while playing goes on from the same place', async ({ page }) => {
  await open(page, `\\tempo 60 . ${song(0, Array(8).fill('0.6').join(' | '))}`);
  await button(page, 'Cuenta').click();
  await page.keyboard.press('End');
  await page.keyboard.press('Home');
  await button(page, 'Reproducir').click();
  // Pasada la cuenta.
  await expect.poll(() => tick(page), { timeout: 12_000 }).toBeGreaterThan(4000);
  const before = await tick(page);
  await choose(page, /^Drop D/);
  await expect(note(page)).toHaveText('D');
  // Con otra cuenta tardaría 4 s más en avanzar.
  await expect.poll(() => tick(page), { timeout: 2500 }).toBeGreaterThan(before + 960);
  expect(await tick(page)).toBeLessThan(before + 960 * 4);
  await expect(button(page, 'Pausar')).toBeVisible();
});
