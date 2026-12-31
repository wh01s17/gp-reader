import { expect, type Page, test } from '@playwright/test';

/** Avanza con Tab hasta un control, como alguien que no usa ratón. */
async function tabTo(page: Page, name: string) {
  const target = page.getByLabel(name, { exact: true }).or(page.getByRole('button', { name }));
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    if (await target.first().evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error(`"${name}" is not reachable with Tab`);
}

test('a whole practice session works without a mouse', async ({ page }) => {
  await page.goto('/');
  await tabTo(page, 'Probar con un ejercicio');
  await page.keyboard.press('Enter');
  const play = page.getByRole('button', { name: 'Reproducir' });
  await expect(play).toBeEnabled({ timeout: 15_000 });

  await tabTo(page, 'Primer compás del bucle');
  await page.keyboard.type('3');
  await page.keyboard.press('Tab');
  await page.keyboard.type('4');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Bucle', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  // El campo conserva el foco: se sale con Tab y los atajos vuelven.
  await page.keyboard.press('Tab');
  for (const key of ['-', '-', 'm', 'n', 'Shift+Space']) await page.keyboard.press(key);
  await expect(page.getByRole('button', { name: 'Pausar' })).toBeVisible();
  await expect(page.getByLabel('Velocidad en porcentaje')).toHaveValue('90');
  await expect(page.getByText(/^Compás [34] de/)).toBeVisible();

  await page.keyboard.press('o');
  await tabTo(page, 'Elegir archivo');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Elegir archivo' })).toBeHidden();
  // El foco vuelve a donde estaba, y los atajos siguen.
  await page.keyboard.press('0');
  await expect(page.getByLabel('Velocidad en porcentaje')).toHaveValue('100');
});

test('a menu opened with its key comes next, and gives the focus back', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Probar con un ejercicio' }).click();
  await expect(page.getByRole('button', { name: 'Reproducir' })).toBeEnabled({ timeout: 15_000 });
  const trainer = page.getByRole('button', { name: 'Entrenador' });
  for (const [key, first] of [
    ['o', page.getByRole('button', { name: 'Elegir archivo' })],
    ['e', page.getByLabel('Tónica')],
  ] as const) {
    await trainer.focus();
    await page.keyboard.press(key);
    await expect(first).toBeVisible();
    await page.keyboard.press('Tab');
    await expect(first).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(first).toBeHidden();
    await expect(trainer).toBeFocused();
  }
});
