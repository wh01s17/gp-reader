import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const bar = (page: Page, n: number) => button(page, `Compás ${n} de 8`);
const tick = (page: Page) => page.getByTestId('time').getAttribute('data-tick').then(Number);

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await button(page, 'Probar con un ejercicio').click();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
});

test('the transport steps by bar, jumps to both ends and stays inside the loop', async ({
  page,
}) => {
  await button(page, 'Ir al último compás').click();
  await expect(bar(page, 8)).toBeVisible();
  await button(page, 'Compás anterior').click();
  await expect(bar(page, 7)).toBeVisible();
  await button(page, 'Volver al inicio').click();
  await expect(bar(page, 1)).toBeVisible();
  await button(page, 'Compás siguiente').click();
  await expect(bar(page, 2)).toBeVisible();

  const end = page.getByLabel('Último compás del bucle');
  await end.fill('4');
  await end.press('Enter');
  await button(page, 'Ir al último compás').click();
  await expect(bar(page, 4)).toBeVisible();
  await button(page, 'Reproducir').click();
  await expect.poll(() => tick(page)).toBeGreaterThan(3 * 3840);
  await button(page, 'Detener').click();
  await expect(button(page, 'Reproducir')).toBeVisible();
  await expect.poll(() => tick(page)).toBe(3840);
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'true');
});

test('jump validates the bar number, cancels with Escape and leaves a loop when needed', async ({
  page,
}) => {
  await button(page, 'Bucle').click();
  await bar(page, 1).click();
  const input = page.getByRole('spinbutton', { name: 'Ir al compás' });
  await input.fill('9');
  await input.press('Enter');
  await expect(input).toBeVisible();
  await input.press('Escape');
  await expect(bar(page, 1)).toBeFocused();
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'true');

  await bar(page, 1).press('Enter');
  await input.fill('5');
  await input.press('Enter');
  await expect(bar(page, 5)).toBeVisible();
  await expect(button(page, 'Bucle')).toHaveAttribute('aria-pressed', 'false');
  await page.keyboard.press('Space');
  await expect(button(page, 'Pausar')).toBeVisible();
  await page.keyboard.press('Shift+Space');
  await expect(bar(page, 1)).toBeVisible();
  await expect.poll(() => tick(page)).toBeGreaterThan(240);
  await expect(button(page, 'Pausar')).toBeVisible();
  await button(page, 'Detener').click();
  await expect.poll(() => tick(page)).toBe(0);
});

test('restoring the original speed stops the trainer and keeps playing', async ({ page }) => {
  await button(page, 'Entrenador').click();
  await button(page, 'Reproducir').click();
  await expect(button(page, 'Pausar')).toBeVisible();
  await button(page, 'Restablecer velocidad').click();
  await expect(page.getByLabel('Velocidad en porcentaje')).toHaveValue('100');
  await expect(button(page, 'Entrenador')).toHaveAttribute('aria-pressed', 'false');
  await expect(button(page, 'Pausar')).toBeVisible();
  await expect(button(page, 'Restablecer velocidad')).toBeDisabled();
});
