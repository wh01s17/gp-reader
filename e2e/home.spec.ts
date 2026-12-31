import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const shape = (page: Page, string: number) =>
  page
    .locator('[data-home-neck] path')
    .nth(string - 1)
    .getAttribute('d');

test('the strings answer to the pointer and come back to rest', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const neck = page.locator('[data-home-neck]');
  // Con la muestra detenida, las cuerdas solo las mueve el puntero.
  await button(page, 'Detener la muestra').click();
  await page.waitForTimeout(3000);
  const rest = await shape(page, 1);
  const box = await neck.boundingBox();
  if (!box) throw new Error('the neck is not on the page');
  await page.mouse.move(box.x + 500, box.y + 2);
  await page.mouse.move(box.x + 502, box.y + 60, { steps: 8 });
  expect(await shape(page, 1)).not.toBe(rest);
  await expect(neck.locator('.note').first()).toHaveCSS('opacity', '1');
  await page.mouse.move(box.x + 502, 10);
  const height = () =>
    shape(page, 1).then((d) =>
      Math.abs(Number(d?.match(/[QL]\S+ (\S+)/)?.[1]) - Number(rest?.match(/^M\S+ ([\d.]+)/)?.[1])),
    );
  await expect.poll(height).toBeLessThan(0.01);
});

test('the sample speed drives the sample and the exercise', async ({ page }) => {
  await page.goto('/');
  for (let i = 0; i < 4; i++) await page.keyboard.press('-');
  await button(page, 'Más lento').click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('GP Reader');
  await expect(page.getByTestId('sample-speed')).toHaveText('75 %');
  await page.keyboard.press('Space');
  await expect(button(page, 'Mover la muestra')).toBeVisible();
  await button(page, 'Probar con un ejercicio').click();
  await expect(page.getByLabel('Velocidad en porcentaje')).toHaveValue('75');
});

test('the exercise starts at the speed shown at home, not at the last one', async ({ page }) => {
  const speed = page.getByLabel('Velocidad en porcentaje');
  await page.goto('/');
  for (let i = 0; i < 5; i++) await page.keyboard.press('-');
  await button(page, 'Probar con un ejercicio').click();
  await expect(speed).toHaveValue('75');
  await page.reload();
  await expect(page.getByTestId('sample-speed')).toHaveText('100 %');
  await button(page, 'Probar con un ejercicio').click();
  await expect(speed).toHaveValue('100');
});

test('opening a song leaves no trace of the transition', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Probar con un ejercicio').click();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  await expect(page.locator('body > svg')).toHaveCount(0);
  for (const place of ['top', 'side', 'bottom'])
    for (const part of await page.locator(`[data-enter=${place}] > *`).all())
      await expect(part).toHaveCSS('opacity', '1');
  await expect(page.locator('[data-practice-neck] svg')).toHaveCSS('opacity', '1');
});

test('with reduced motion everything is in place at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  const before = await shape(page, 3);
  const box = await page.locator('[data-home-neck]').boundingBox();
  if (!box) throw new Error('the neck is not on the page');
  await page.mouse.click(box.x + 400, box.y + box.height / 2);
  // Solo aparece la nota: la cuerda no se mueve.
  const height = (d: string | null) => d?.match(/^M\S+ ([\d.]+)/)?.[1];
  expect((await shape(page, 3))?.match(/[QL]\S+ (\S+)/)?.[1]).toBe(height(before));
  await button(page, 'Probar con un ejercicio').click();
  await expect(button(page, 'Reproducir')).toBeVisible();
  await expect(page.locator('body > svg')).toHaveCount(0);
});

test('help and about open from the start screen and from a song', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Atajos de teclado' })).toBeVisible();
  await page.keyboard.press('Escape');
  await button(page, 'Acerca de').click();
  const about = page.getByRole('dialog', { name: 'Acerca de GP Reader' });
  await expect(about.getByText(/^Versión \d+\.\d+\.\d+$/)).toBeVisible();
  await expect(about.getByRole('link', { name: 'alphaTab' })).toBeVisible();
  await button(page, 'Cerrar').click();
  await expect(about).toBeHidden();

  await button(page, 'Probar con un ejercicio').click();
  await button(page, 'Más opciones').click();
  await button(page, 'Acerca de GP Reader').click();
  await expect(about).toBeVisible();
});

test('the home shows the neck chosen in the settings', async ({ page }) => {
  await page.goto('/');
  const fill = (part: string) =>
    page
      .locator(`[data-home-neck] ${part}`)
      .first()
      .evaluate((el) => getComputedStyle(el).fill);
  const stroke = (n: number) =>
    page
      .locator('[data-home-neck] .string path:first-child')
      .nth(n)
      .evaluate((el) => getComputedStyle(el).stroke);
  // De entrada las cuerdas van de un solo color.
  await expect(page.locator('[data-home-neck] .string')).toHaveCount(6);
  expect(await stroke(0)).toBe(await stroke(5));

  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Mástil' }).click();
  await page.getByRole('radio', { name: 'Azul' }).check();
  await expect.poll(() => fill('.wood')).toBe('rgb(23, 58, 107)');
  await page.getByRole('radio', { name: 'De colores' }).check();
  await expect.poll(async () => (await stroke(0)) === (await stroke(5))).toBe(false);
});
