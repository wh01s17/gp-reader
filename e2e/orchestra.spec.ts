import { expect, type Page, test } from '@playwright/test';

const part = (name: string, program: number, notes: string) =>
  `\\track "${name}" \\staff {score} \\instrument ${program} \\ts 4 4 ${notes}`;
const SONG = `\\title "Orquesta de prueba" \\tempo 120
.
\\track "Guitarra" \\staff {tabs} \\instrument 25 \\ts 4 4 :4 5.3 7.3 8.3 5.3 | 5.3 7.3 8.3 5.3
${part('Flauta', 73, 'c5.4 d5.4 e5.4 f5.4 | c5.1')}
${part('Violín', 40, 'c5.1 | d5.1')}
${part('Violonchelo', 42, 'c4.1 | d4.1')}`;

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const names = (page: Page) => page.locator('.at-surface text');
const active = (page: Page) => page.locator('[aria-current=true]');

async function open(page: Page, song = SONG) {
  await page.goto('/');
  const buffer = Buffer.from(song);
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'orquesta.alphatex', mimeType: 'text/plain', buffer });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

test('shows every instrument at once and comes back to the tablature', async ({ page }) => {
  await open(page);
  await expect(names(page).filter({ hasText: 'Violín' })).toHaveCount(0);
  await button(page, 'Orquesta').click();
  for (const name of ['Guitarra', 'Flauta', 'Violín', 'Violonchelo'])
    await expect(names(page).filter({ hasText: name }).first()).toBeVisible();
  await expect(button(page, 'Partitura')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Tablatura')).toHaveAttribute('aria-pressed', 'false');
  // Suena igual que siempre.
  await button(page, 'Reproducir').click();
  await expect(button(page, 'Pausar')).toBeVisible();
  await button(page, 'Pausar').click();

  // Se recuerda al volver a abrirla.
  await open(page);
  await expect(button(page, 'Orquesta')).toHaveAttribute('aria-pressed', 'true');
  await expect(names(page).filter({ hasText: 'Violonchelo' }).first()).toBeVisible();

  await page.keyboard.press('Shift+O');
  await expect(names(page).filter({ hasText: 'Flauta' })).toHaveCount(0);
  await expect(button(page, 'Tablatura')).toHaveAttribute('aria-pressed', 'true');
});

test('writes in any instrument, going down from one to the next', async ({ page }) => {
  await open(page);
  await button(page, 'Orquesta').click();
  await page.keyboard.press('Shift+E');
  await expect(page.locator('.edit-cursor')).toBeVisible();
  await expect(active(page)).toHaveText('Guitarra');
  const seen: string[] = ['Guitarra'];
  for (let i = 0; i < 80 && seen.at(-1) !== 'Violonchelo'; i++) {
    await page.keyboard.press('ArrowDown');
    const now = (await active(page).innerText()).trim();
    if (seen.at(-1) !== now) seen.push(now);
  }
  expect(seen).toEqual(['Guitarra', 'Flauta', 'Violín', 'Violonchelo']);
  await page.keyboard.press('Control+ArrowUp');
  await expect(active(page)).toHaveText('Violín');
  await page.keyboard.press('g');
  const bar = page.getByRole('region', { name: 'Edición' });
  await expect(bar).toContainText('Compás 1, tiempo 1, G');
  await expect(names(page).filter({ hasText: 'Flauta' }).first()).toBeVisible();
});

test('a song with one instrument has no orchestra to show', async ({ page }) => {
  await open(page, SONG.split('\n').slice(0, 3).join('\n'));
  await expect(button(page, 'Orquesta')).toBeDisabled();
});

const track = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Pistas' }).getByRole('button', { name, exact: true });
const listed = (page: Page) =>
  page.getByRole('navigation', { name: 'Pistas' }).locator('.select').allInnerTexts();

test('instruments are added, moved and removed, each with its own mix', async ({ page }) => {
  await open(page);
  const before = await listed(page);
  const [first = '', second = ''] = before;
  await button(page, 'Orquesta').click();
  await button(page, `Silenciar: ${second}`).click();
  const muted = button(page, `Silenciar: ${second}`);
  await expect(muted).toHaveAttribute('aria-pressed', 'true');

  // Agregar empieza a editar, y se escribe de inmediato en el nuevo.
  await button(page, 'Agregar instrumento').click();
  await page.getByPlaceholder('Buscar instrumento').fill('viola');
  await page.keyboard.press('Enter');
  await expect(track(page, 'Viola')).toHaveAttribute('aria-current', 'true');
  await expect(page.locator('.at-surface')).toContainText('Viola');
  await page.keyboard.press('c');
  await expect(button(page, 'Deshacer')).toHaveAttribute('title', /Escribir nota/);
  await expect(muted).toHaveAttribute('aria-pressed', 'true');

  // La mezcla sigue a su pista al moverla y al quitarla, y vuelve con ella.
  await track(page, second).click();
  await button(page, `Subir ${second}`).click();
  await expect.poll(async () => (await listed(page)).slice(0, 2)).toEqual([second, first]);
  await expect(muted).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, `Silenciar: ${first}`)).toHaveAttribute('aria-pressed', 'false');
  await button(page, `Quitar ${second}`).click();
  await expect(track(page, second)).toHaveCount(0);
  await expect(button(page, `Silenciar: ${first}`)).toHaveAttribute('aria-pressed', 'false');
  await button(page, 'Deshacer').click();
  await expect(track(page, second)).toHaveAttribute('aria-current', 'true');
  await expect(muted).toHaveAttribute('aria-pressed', 'true');
  const after = await listed(page);

  await expect(page.getByText('Cambios guardados')).toBeVisible();
  await page.reload();
  await page.getByRole('list', { name: 'Canciones recientes' }).getByRole('button').first().click();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  expect(await listed(page)).toEqual(after);
});
