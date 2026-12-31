import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const open = (page: Page, name: string, buffer: Buffer) =>
  page.getByTestId('file').setInputFiles({ name, mimeType: '', buffer });

test('a MusicXML guitar with notation and tab opens as tab, and shows both on demand', async ({
  page,
}) => {
  await page.goto('/');
  await open(page, 'dos.musicxml', readFileSync('e2e/fixtures/dos-pentagramas.musicxml'));
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dos pentagramas');
  await expect(
    page.getByRole('button', { name: 'Instrumento de Guitarra: Guitarra acústica' }),
  ).toBeVisible();

  const height = async () => (await page.locator('.at-surface').boundingBox())?.height ?? 0;
  await expect.poll(height).toBeGreaterThan(50);
  const tabOnly = await height();
  await button(page, 'Partitura').click();
  await expect.poll(height).toBeGreaterThan(tabOnly + 40);

  // La primera nota es la sexta cuerda al aire: el mástil la conoce por la tablatura.
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-practice-neck]')).toHaveAttribute(
    'aria-label',
    'Mástil: cuerda 6, traste 3',
  );
  await page.getByRole('button', { name: /^Flauta/ }).click();
  await expect(page.getByText('Esta pista no tiene cuerdas')).toBeVisible();
});

test('a MIDI file opens with its tracks, bars and tab', async ({ page }) => {
  await page.goto('/');
  // Uno hecho aquí mismo: lo que se exporta tiene que poder abrirse.
  await open(
    page,
    'ida.alphatex',
    Buffer.from(`\\title "Ida" \\tempo 90 . \\track "Guitarra" \\staff {score tabs} \\ts 3 4 :8 3.6 0.5 2.5 3.5 0.4 2.4 | 3.4.2{d}
      \\track "Batería" \\instrument percussion :4 36 38 38 | 36 38 38`),
  );
  await expect(page.getByRole('button', { name: 'Reproducir', exact: true })).toBeEnabled({
    timeout: 15_000,
  });
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Archivo', exact: true }).click();
  await page.getByRole('button', { name: 'Exportar MIDI' }).click();
  await open(page, 'vuelta.mid', readFileSync(await (await download).path()));
  await expect(page.getByRole('button', { name: 'Compás 1 de 2' })).toBeVisible({
    timeout: 15_000,
  });
  await expect(page.getByRole('button', { name: 'Reproducir', exact: true })).toBeEnabled();
  await expect(page.getByText('90 BPM')).toBeVisible();
  // Sin título adentro, vale el nombre del archivo.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('vuelta');
  await expect(page.getByRole('button', { name: /^Batería/ })).toBeVisible();
  await expect(page.getByRole('img', { name: /^Mástil/ })).toHaveAttribute(
    'aria-label',
    'Mástil: cuerda 6, traste 3',
  );
});

test('a file it cannot open says what to do instead', async ({ page }) => {
  await page.goto('/');
  await open(page, 'cancion.mid', Buffer.from('MThd\0\0\0\x06\0\x01\0\x01\x01\xe0'));
  await expect(page.getByRole('alert')).toContainText('MIDI');
  await open(page, 'cancion.mscz', Buffer.from('PK\x03\x04........cancion.mscx....'));
  await expect(page.getByRole('alert')).toContainText('MusicXML');
});
