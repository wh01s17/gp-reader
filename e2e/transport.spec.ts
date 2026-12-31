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

test('desktop playback stays centered with the speed beside it', async ({ page }) => {
  const playback = page.getByRole('group', { name: 'Reproducción' });
  const speed = page.getByRole('group', { name: 'Velocidad', exact: true });
  for (const width of [3828, 1360, 1000]) {
    await page.setViewportSize({ width, height: 850 });
    await expect(async () => {
      const transport = await playback.boundingBox();
      const tempo = await speed.boundingBox();
      if (!transport || !tempo) throw new Error('Missing playback or speed controls');
      expect(transport.x + transport.width / 2).toBeCloseTo(width / 2, 0);
      // En una fila va antes; en dos, después, para equilibrar al bucle.
      const gap =
        width > 1332
          ? transport.x - (tempo.x + tempo.width)
          : tempo.x - (transport.x + transport.width);
      expect(gap).toBeGreaterThan(0);
      expect(gap).toBeLessThan(32);
      expect(tempo.y + tempo.height).toBeCloseTo(transport.y + transport.height, 0);
    }).toPass({ timeout: 5000 });
  }
});
