import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function open(page: Page) {
  await page.goto('/');
  await button(page, 'Probar con un ejercicio').click();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

test('files and settings live in two menus, and shortcuts reach them closed', async ({ page }) => {
  await open(page);
  await page.keyboard.press('o');
  await expect(button(page, 'Elegir archivo')).toBeVisible();
  await expect(button(page, 'Exportar MIDI')).toBeVisible();
  await page.keyboard.press('Escape');

  await button(page, 'Ajustes').click();
  const tab = (name: string) => page.getByRole('tab', { name, exact: true });
  await tab('Tema').press('ArrowDown');
  await expect(tab('Disposición')).toBeFocused();
  await tab('Metrónomo').click();
  await button(page, 'Acento en el pulso 2').click();
  await expect(button(page, 'Acento en el pulso 2')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');

  await page.keyboard.press('?');
  await expect(page.getByRole('dialog', { name: 'Atajos de teclado' })).toBeVisible();
});

test('the bar fits at every width without cutting its buttons', async ({ page }) => {
  await open(page);
  for (const [width, height, rows] of [
    [1920, 1080, 1],
    [1280, 720, 1],
    [1000, 700, 2],
    [800, 700, 2],
  ] as const) {
    await page.setViewportSize({ width, height });
    for (const name of ['Archivo', 'Tablatura', 'Orquesta', 'Acorde', 'Editar', 'Ajustes'])
      await expect(button(page, name)).toBeInViewport({ ratio: 1 });
    const title = page.getByRole('navigation').getByText('Ejercicio en Mi menor');
    await expect(title).toBeInViewport({ ratio: 1 });
    expect(await title.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    const tall = (await page.locator('header').first().boundingBox())?.height ?? 0;
    expect(Math.round(tall / 50)).toBe(rows);
  }
});

test('the classic bar is chosen in the settings and works like a desktop one', async ({ page }) => {
  await open(page);
  await expect(button(page, 'Edición')).toBeHidden();
  await button(page, 'Ajustes').click();
  await page.getByRole('tab', { name: 'Disposición' }).click();
  await page.getByRole('radio', { name: 'Clásica' }).check();
  await page.keyboard.press('Escape');
  await page.reload();
  await open(page);

  // Con uno abierto basta pasar el mouse por otro.
  await button(page, 'Edición').click();
  await expect(page.getByRole('menuitem', { name: 'Deshacer' })).toBeDisabled();
  await button(page, 'Ver').hover();
  await expect(page.getByRole('menu', { name: 'Edición' })).toBeHidden();
  const check = (name: string) => page.getByRole('menuitemcheckbox', { name, exact: true });
  await expect(check('Teclado')).toHaveAttribute('aria-checked', 'false');
  await check('Teclado').click();
  await expect(page.getByRole('menu')).toBeHidden();
  await expect(button(page, 'Teclado')).toHaveAttribute('aria-pressed', 'true');

  // Y todo con el teclado, sin mover la canción.
  await button(page, 'Edición').focus();
  await page.keyboard.press('ArrowDown');
  await expect(check('Editar la canción')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Edición' })).toBeVisible();
  await button(page, 'Ver').focus();
  await page.keyboard.press('ArrowRight');
  await expect(button(page, 'Reproducción')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('menuitem', { name: 'Afinador' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Tónica')).toBeVisible();
  await expect(page.getByText('Compás 1, tiempo 1')).toBeVisible();
  await page.keyboard.press('Escape');

  for (const width of [1920, 1366, 1240, 1000, 800]) {
    await page.setViewportSize({ width, height: 700 });
    for (const name of ['Archivo', 'Herramientas', 'Ayuda', 'Tablatura', 'Acorde', 'Editar'])
      await expect(button(page, name)).toBeInViewport({ ratio: 1 });
  }
  // En un teléfono no cabe: queda la simple.
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(button(page, 'Edición')).toBeHidden();
  await expect(button(page, 'Archivo')).toBeInViewport({ ratio: 1 });
});
