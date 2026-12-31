import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const signs = (page: Page) => page.getByRole('checkbox', { name: 'Signos de repetir compases' });
/** Los trastes a la vista, en orden. */
const frets = (page: Page) =>
  page
    .locator('.at-surface svg text')
    .allTextContents()
    .then((all) => all.filter((text) => /^(5|7|12)$/.test(text)).join(' '));

const RIFF = `\\title "Riff" \\tempo 120 . \\track "G" \\staff {tabs} \\ts 2 4 :4 5.4 7.4 | 7.4 5.4 |
  \\simile firstofdouble r | \\simile secondofdouble r | \\simile none 12.4 12.4`;
const SHORT = '5 7 7 5 12 12';
const WHOLE = '5 7 7 5 5 7 7 5 12 12';

async function open(page: Page) {
  await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'riff.alphatex', mimeType: 'text/plain', buffer: Buffer.from(RIFF) });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

async function toggle(page: Page) {
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Hoja', exact: true }).click();
  await signs(page).click();
  await page.keyboard.press('Escape');
}

test('repeated bars can show their notes, which can be edited', async ({ page }) => {
  await open(page);
  await expect.poll(() => frets(page)).toBe(SHORT);
  await toggle(page);
  await expect.poll(() => frets(page)).toBe(WHOLE);
  await expect(button(page, 'Reproducir')).toBeEnabled();
  await toggle(page);
  await expect.poll(() => frets(page)).toBe(SHORT);

  // Se recuerda, y vale para la canción que se abra después.
  await toggle(page);
  await expect.poll(() => frets(page)).toBe(WHOLE);
  await page.reload();
  await open(page);
  await expect.poll(() => frets(page)).toBe(WHOLE);

  await button(page, 'Editar').click();
  await page.keyboard.press('Control+ArrowRight');
  await page.keyboard.press('Control+ArrowRight');
  await expect(page.getByText('Compás 3 de 5')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Delete');
  await expect.poll(() => frets(page)).toBe('5 7 7 5 7 7 5 12 12');
  await page.keyboard.press('Control+z');
  await expect.poll(() => frets(page)).toBe(WHOLE);
});

test('switching while playing keeps the song going', async ({ page }) => {
  await open(page);
  await button(page, 'Bucle').click();
  await button(page, 'Reproducir').click();
  await expect(button(page, 'Pausar')).toBeVisible();
  await toggle(page);
  await expect.poll(() => frets(page)).toBe(WHOLE);
  await expect(button(page, 'Pausar')).toBeVisible();
});
