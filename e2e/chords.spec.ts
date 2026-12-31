import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const chord = (page: Page) => page.getByTestId('chord');
const card = (page: Page) => page.getByRole('group', { name: 'Acorde' });

async function open(page: Page, tex: string) {
  await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'acordes.alphatex', mimeType: 'text/plain', buffer: Buffer.from(tex) });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}
/** Do, Do con Mi en el bajo, una nota suelta y Fa con cejilla. */
const song = (capo = 0) =>
  `\\tempo 200 . \\track "A" \\staff {tabs} \\tuning e4 b3 g3 d3 a2 e2 \\capo ${capo} \\instrument 25
  :1 (3.5 2.4 0.3 1.2 0.1) | (0.6 3.5 2.4 0.3 1.2 0.1) | 3.1 | (1.6 3.5 3.4 2.3 1.2 1.1)`;

test('names the chord under the cursor, its inversion and its fingering', async ({ page }) => {
  await open(page, song());
  await expect(card(page)).toHaveCount(0);
  await button(page, 'Acorde').click();
  await expect(chord(page)).toHaveText('C');
  // x32010: tres dedos, dos cuerdas al aire y una muda.
  await expect(page.locator('.finger')).toHaveCount(3);
  await expect(page.locator('.diagram .open')).toHaveCount(2);
  await expect(page.locator('.muted')).toHaveCount(1);

  await page.keyboard.press('ArrowRight');
  await expect(chord(page)).toHaveText('C/E');
  await page.keyboard.press('ArrowRight');
  await expect(card(page)).toHaveText('Sin acorde');
  await page.keyboard.press('ArrowRight');
  await expect(chord(page)).toHaveText('F');
  await expect(page.locator('.barre')).toHaveCount(1);
});

test('says what is heard with a capo, another tone and another tuning', async ({ page }) => {
  await open(page, song(2));
  await page.keyboard.press('a');
  await expect(chord(page)).toHaveText('D');
  await expect(page.locator('.finger')).toHaveCount(3);
  await button(page, 'Bajar un semitono la canción').click();
  await expect(chord(page)).toHaveText('C#');
  // Silenciada se sigue viendo.
  await button(page, 'Silenciar: A').click();
  await expect(chord(page)).toHaveText('C#');
  await page.getByRole('button', { name: /^Afinación de A/ }).click();
  await button(page, 'Bajar la cuerda 1').click();
  await page.keyboard.press('Escape');
  // Con tercera mayor y menor a la vez ya no es un acorde conocido.
  await expect(card(page)).toHaveText('Sin acorde');
});

test('mirrors for left-handed', async ({ page }) => {
  await open(page, song());
  await page.keyboard.press('a');
  const muted = async () => {
    const [mark, all] = [
      await page.locator('.muted').boundingBox(),
      await page.locator('.diagram').boundingBox(),
    ];
    return (mark?.x ?? 0) - (all?.x ?? 0) < (all?.width ?? 0) / 2 ? 'left' : 'right';
  };
  expect(await muted()).toBe('left');
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Mástil' }).click();
  await page.getByRole('checkbox', { name: /zurd/i }).check();
  await page.keyboard.press('Escape');
  expect(await muted()).toBe('right');
});

test('while playing the last chord stays, and the setting is kept', async ({ page }) => {
  await open(page, song());
  await page.keyboard.press('a');
  await button(page, 'Reproducir').click();
  await expect(chord(page)).toHaveText('C/E');
  await expect(card(page)).toHaveClass(/past/);
  await expect(chord(page)).toHaveText('C/E');
  await expect(chord(page)).toHaveText('F');
  await open(page, song());
  await expect(button(page, 'Acorde')).toHaveAttribute('aria-pressed', 'true');
  await expect(chord(page)).toBeVisible();
});

test('on a phone it is in the scale menu and the neck still scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await open(page, song());
  await button(page, 'Escala').click();
  await page.getByLabel('Mostrar el acorde que suena').check();
  await page.keyboard.press('Escape');
  await expect(chord(page)).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
  const scroll = await page
    .locator('[data-practice-neck]')
    .evaluate((el) => (el.parentElement?.scrollWidth ?? 0) > (el.parentElement?.clientWidth ?? 0));
  expect(scroll).toBe(true);
});
