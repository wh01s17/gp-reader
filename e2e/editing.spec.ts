import { readFileSync } from 'node:fs';
// biome-ignore lint/style/noRestrictedImports: reads the saved file back, outside the app
import { importer, Settings } from '@coderline/alphatab';
import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true });
const editBar = (page: Page) => page.getByRole('region', { name: 'Edición' });
const tabs = (page: Page) => page.getByRole('navigation', { name: 'Tablaturas abiertas' });
const neckNotes = (page: Page) => page.getByTestId('neck-note');
const TITLE = 'Para editar';
const SONG = `\\title "${TITLE}" . \\track "Guitarra" \\staff {tabs} :4 5.3 7.3 r r | 3.4 r r r | r.1 | r.1`;

const failures: string[] = [];
test.beforeEach(({ page }) => {
  failures.length = 0;
  page.on('pageerror', (error) => failures.push(error.message));
});
test.afterEach(() => expect(failures).toEqual([]));

async function open(page: Page, song = SONG, title = TITLE) {
  if (page.url() === 'about:blank') await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'cancion.alphatex', mimeType: 'text/plain', buffer: Buffer.from(song) });
  await expect(page.getByRole('heading', { name: title })).toBeVisible();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

async function type(page: Page, keys: string) {
  for (const key of keys.split(' ')) await page.keyboard.press(key);
}

async function download(page: Page) {
  const file = page.waitForEvent('download');
  await page.keyboard.press('Control+s');
  const saved = await file;
  return { name: saved.suggestedFilename(), bytes: readFileSync(await saved.path()) };
}

/** Por compás, cada tiempo como `cuerda:traste/figura`, `r` si es silencio y `=` si viene ligado. */
function read(bytes: Buffer): string[] {
  const score = importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(bytes), new Settings());
  const staff = score.tracks[0]?.staves[0];
  return (staff?.bars ?? []).map((bar) =>
    (bar.voices[0]?.beats ?? [])
      .map((beat) => {
        const notes = beat.notes.map(
          (n) => `${n.isTieDestination ? '=' : ''}${7 - n.string}:${n.fret}`,
        );
        const triplet = beat.hasTuplet ? 't' : '';
        return `${notes.join('+') || 'r'}/${beat.duration}${'.'.repeat(beat.dots)}${triplet}`;
      })
      .join(' '),
  );
}

test('eight bars are written with the keyboard alone, saved, and open again', async ({ page }) => {
  const empty = `\\title "${TITLE}" . \\track "Guitarra" \\staff {tabs} ${Array(8).fill('r.1').join(' | ')}`;
  await open(page, empty);
  await type(page, 'Shift+E');
  await expect(editBar(page)).toBeVisible();
  // Los compases traen un silencio de redonda: se escribe encima con la figura elegida.
  await type(page, '0 ArrowRight 3 ArrowRight 5 ArrowRight r ArrowRight');
  await type(page, '- 1 2 ArrowDown 1 2 ArrowRight l ArrowRight');
  await type(page, '. 7 ArrowRight . + 5 ArrowRight');
  await type(page, '+ 1 ArrowRight 2 ArrowRight 3 ArrowRight 4 ArrowRight');
  await type(page, '5 ArrowRight 6 ArrowRight 7 ArrowRight 8 ArrowRight');
  await type(page, '/ - 5 ArrowRight 7 ArrowRight 8 ArrowRight / - r ArrowRight');
  await type(page, '- 1 0 ArrowRight ArrowUp - 3 ArrowDown 3 ArrowDown 2 ArrowRight 0');
  await type(page, 'ArrowDown ArrowDown ArrowDown 1 2');
  const { name, bytes } = await download(page);
  expect(name).toBe(`${TITLE} (editado).gp`);
  const written = read(bytes);
  expect(written).toEqual([
    '1:0/4 1:3/4 1:5/4 r/4',
    '1:12+2:12/2 =2:12/2',
    '2:7/2. 2:5/4',
    '2:1/8 2:2/8 2:3/8 2:4/8 2:5/8 2:6/8 2:7/8 2:8/8',
    '2:5/4t 2:7/4t 2:8/4t r/2',
    '2:10/1',
    '1:3+2:3+3:2/1',
    '3:0+6:12/1',
  ]);

  await page
    .getByTestId('file')
    .setInputFiles({ name: 'guardada.gp', mimeType: 'application/octet-stream', buffer: bytes });
  await expect(tabs(page).getByRole('button', { name: /^Cerrar/ })).toHaveCount(2);
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  expect(read((await download(page)).bytes)).toEqual(written);
});

test('changes stay after closing the page, and the original can come back', async ({ page }) => {
  await open(page);
  await expect(neckNotes(page)).toHaveCount(1);
  await type(page, 'Shift+E ArrowDown ArrowDown 9');
  await expect(editBar(page)).toContainText('Cambios guardados en este navegador');
  await page.reload();
  await page
    .getByRole('list', { name: 'Canciones recientes' })
    .getByRole('button', { name: new RegExp(`^${TITLE}`) })
    .click();
  await expect(page.getByText('Editada', { exact: true })).toBeVisible();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  expect(read((await download(page)).bytes)[0]).toBe('3:9/4 3:7/4 r/4 r/4');

  await button(page, 'Editar').click();
  await button(page, 'Descartar y salir').click();
  await button(page, 'Volver al archivo original').click();
  await expect(page.getByText('Editada', { exact: true })).toBeHidden();
  await expect(editBar(page)).toBeHidden();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  expect(read((await download(page)).bytes)[0]).toBe('3:5/4 3:7/4 r/4 r/4');
});

test('leaving can keep the changes or discard only those of now', async ({ page }) => {
  await open(page);
  // Sin cambios no pregunta.
  await button(page, 'Editar').click();
  await button(page, 'Descartar y salir').click();
  await expect(editBar(page)).toBeHidden();

  await type(page, 'Shift+E 1');
  await button(page, 'Guardar y salir').click();
  await expect(editBar(page)).toBeHidden();
  expect(read((await download(page)).bytes)[0]).toBe('3:5+1:1/4 3:7/4 r/4 r/4');

  await type(page, 'Shift+E Control+z 4 ArrowRight 8');
  await button(page, 'Descartar y salir').click();
  await button(page, 'Descartar los cambios de ahora').click();
  await expect(editBar(page)).toBeHidden();
  expect(read((await download(page)).bytes)[0]).toBe('3:5+1:1/4 3:7/4 r/4 r/4');
});

test('typing fast loses nothing, and everything can be undone', async ({ page }) => {
  await open(page);
  await type(page, 'Shift+E Control+Delete Control+Delete Control+Delete 1 2 + + / Alt+ArrowDown');
  await type(page, 'Insert r Control+Delete Alt+-');
  await expect(page.getByLabel('Velocidad en porcentaje')).toHaveValue('95');
  await expect(editBar(page)).toContainText('Compás 1: falta');
  const undo = button(page, 'Deshacer');
  while (await undo.isEnabled()) await undo.click();
  await expect(page.getByText('Editada', { exact: true })).toBeHidden();
  expect(read((await download(page)).bytes)[0]).toBe('3:5/4 3:7/4 r/4 r/4');
});

test('the neck and the sheet take clicks, and the result sounds', async ({ page }) => {
  await open(page);
  await button(page, 'Editar').click();
  const neck = page.locator('[data-practice-neck]');
  const box = await neck.boundingBox();
  if (!box) throw new Error('No neck');
  const press = () => page.mouse.click(box.x + 6, box.y + 6);
  await press();
  await expect(editBar(page)).toContainText('Compás 1, tiempo 1, cuerda 1');
  await expect(neckNotes(page)).toHaveCount(2);
  await press();
  await expect(neckNotes(page)).toHaveCount(1);
  await press();
  await page.keyboard.press('Space');
  await expect(button(page, 'Pausar')).toBeVisible();
  await page.keyboard.press('Space');
  // Vuelve a donde se escribe.
  await expect(neckNotes(page)).toHaveCount(2);

  const mark = page.locator('.edit-cursor');
  const at = await mark.boundingBox();
  await type(page, 'ArrowRight ArrowDown ArrowDown');
  await expect(editBar(page)).toContainText('Compás 1, tiempo 2, cuerda 3');
  if (!at) throw new Error('No cursor');
  await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2);
  await expect(editBar(page)).toContainText('Compás 1, tiempo 1, cuerda 1');
});

test('effects are put from the panel and the keyboard, and reach the saved file', async ({
  page,
}) => {
  await open(page);
  await button(page, 'Editar').click();
  await expect(button(page, 'Efectos')).toBeEnabled();
  await type(page, 'ArrowDown ArrowDown h v');
  await expect(editBar(page)).toContainText('Ligado, Vibrato');
  await button(page, 'Efectos').click();
  const panel = page.locator('[popover]:popover-open');
  await expect(panel.getByRole('button', { name: 'Ligado', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await panel.getByRole('button', { name: 'Vibrato amplio' }).click();
  await panel.getByRole('button', { name: 'pp', exact: true }).click();
  await expect(editBar(page)).toContainText('Ligado, Vibrato amplio');
  // Escape cierra el panel y se sigue editando.
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await type(page, 'ArrowRight p');
  await expect(editBar(page)).toContainText('tiempo 2, cuerda 3Palm mute');
  await type(page, 'ArrowRight');
  await button(page, 'Efectos').click();
  await expect(panel.getByRole('button', { name: 'Palm mute' })).toBeDisabled();
  await page.keyboard.press('Escape');

  const { bytes } = await download(page);
  const score = importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(bytes), new Settings());
  const beats = score.tracks[0]?.staves[0]?.bars[0]?.voices[0]?.beats ?? [];
  const [first, second] = beats.map((beat) => beat.notes[0]);
  expect([first?.isHammerPullOrigin, first?.vibrato, beats[0]?.dynamics]).toEqual([true, 2, 1]);
  expect(second?.isPalmMute).toBe(true);
  await type(page, 'Control+z');
  await expect(editBar(page)).not.toContainText('Palm mute');
});

test('a bend is drawn with the mouse and the keyboard, and reaches the saved file', async ({
  page,
}) => {
  await open(page);
  await button(page, 'Editar').click();
  await expect(button(page, 'Efectos')).toBeEnabled();
  await type(page, 'ArrowDown ArrowDown b');
  await expect(editBar(page)).toContainText('Bend de 1 tono');
  await button(page, 'Efectos').click();
  const panel = page.locator('[popover]:popover-open');
  const point = (name: string) => panel.getByRole('slider', { name });
  await expect(panel.getByRole('slider')).toHaveCount(2);
  await button(page, 'Bend y soltar').click();
  await expect(panel.getByRole('slider')).toHaveCount(4);
  await button(page, '2 tonos').click();
  await expect(point('Punto 2 de 4')).toHaveAttribute(
    'aria-valuetext',
    '2 tonos, al 25 % de la nota',
  );

  // Una vez arrastrado, un solo paso para deshacer.
  const box = await point('Punto 4 de 4').boundingBox();
  if (!box) throw new Error('No point');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, box.y, { steps: 5 });
  // Más allá del final de la curva, pero dentro de la ventana: Firefox no informa lo de fuera.
  await page.mouse.move(box.x + 120, box.y + box.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect(point('Punto 4 de 4')).toHaveAttribute(
    'aria-valuetext',
    '0 tonos, al 100 % de la nota',
  );
  await type(page, 'Control+z');
  await expect(point('Punto 4 de 4')).toHaveAttribute('aria-valuetext', /al 75 %/);

  // Las flechas mueven el punto y no el cursor de la hoja.
  await point('Punto 3 de 4').focus();
  await type(page, 'ArrowDown ArrowRight');
  await expect(point('Punto 2 de 4')).toHaveAttribute('aria-valuetext', /^1 ¾ tonos, al 25 %/);
  await expect(point('Punto 3 de 4')).toHaveAttribute('aria-valuetext', /^1 ¾ tonos, al 55 %/);
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(editBar(page)).toContainText('tiempo 1, cuerda 3Bend y soltar de 1 ¾ tonos');

  const { bytes } = await download(page);
  const score = importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(bytes), new Settings());
  const note = score.tracks[0]?.staves[0]?.bars[0]?.voices[0]?.beats[0]?.notes[0];
  expect(note?.bendPoints?.map(({ offset, value }) => [offset, value])).toEqual([
    [0, 0],
    [15, 7],
    [33, 7],
    [45, 0],
  ]);
});

test('a grace note takes the cursor to choose its fret, and leaves with the same key', async ({
  page,
}) => {
  await open(page);
  await button(page, 'Editar').click();
  await expect(button(page, 'Efectos')).toBeEnabled();
  await type(page, 'ArrowDown ArrowDown ArrowRight g');
  await expect(editBar(page)).toContainText('Compás 1, apoyatura del tiempo 2, cuerda 3');
  await type(page, '9 ArrowRight');
  await expect(editBar(page)).toContainText('Compás 1, tiempo 2, cuerda 3');
  const { bytes } = await download(page);
  expect(read(bytes)[0]).toBe('3:5/4 3:9/8 3:7/4 r/4 r/4');
  await type(page, 'g');
  await expect(editBar(page)).toContainText('Compás 1, tiempo 2, cuerda 3');
  await expect(editBar(page)).not.toContainText('Apoyatura');
  expect(read((await download(page)).bytes)[0]).toBe('3:5/4 3:7/4 r/4 r/4');
});

test('meter, key, tempo and repeats are set from the bar panel and reach the saved file', async ({
  page,
}) => {
  await open(page);
  await button(page, 'Editar').click();
  await expect(button(page, 'Compás')).toBeEnabled();
  await type(page, 'Control+ArrowRight [ Control+ArrowRight ]');
  await button(page, 'Compás').click();
  const panel = page.locator('[popover]:popover-open');
  await expect(panel).toContainText('Desde aquí vuelve al compás 2.');
  const times = panel.getByLabel('Veces que suena en total');
  await times.fill('3');
  await times.press('Enter');
  await button(page, '3/4').click();
  await panel.getByLabel('Tonalidad').selectOption('-1,true');
  const tempo = panel.getByLabel('Tempo en negras por minuto');
  await tempo.fill('90');
  await tempo.press('Enter');
  await expect(button(page, 'Quitar tempo')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);

  const { bytes } = await download(page);
  const score = importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(bytes), new Settings());
  expect(
    score.masterBars.map((bar) => [
      bar.timeSignatureNumerator,
      bar.keySignature,
      bar.tempoAutomations.map(({ value }) => value).join(),
      bar.isRepeatStart,
      bar.repeatCount,
    ]),
  ).toEqual([
    [4, 0, '120', false, 0],
    [4, 0, '', true, 0],
    [3, -1, '90', false, 3],
    [3, -1, '', false, 0],
  ]);

  // Cada cambio es un paso.
  await type(page, 'Control+z Control+z Control+z Control+z Control+z Control+z');
  await expect(button(page, 'Deshacer')).toBeDisabled();
});

test('marked bars are copied with the right button and pasted somewhere else', async ({ page }) => {
  await open(page);
  // Marcados arrastrando, sin haber entrado a editar.
  const spot = (text: string) => page.locator('.at-surface text', { hasText: text }).first();
  const from = await spot('5').boundingBox();
  const to = await spot('3').boundingBox();
  if (!from || !to) throw new Error('No notes');
  const middle = (box: typeof from) => [box.x + box.width / 2, box.y + box.height / 2] as const;
  await page.mouse.move(...middle(from));
  await page.mouse.down();
  await page.mouse.move(...middle(to), { steps: 8 });
  await page.mouse.up();
  await page.mouse.click(...middle(to), { button: 'right' });
  const item = (name: string) => page.getByRole('menuitem', { name });
  await expect(page.getByRole('menu', { name: 'Compases 1 a 2' })).toBeVisible();
  await expect(item('Pegar encima')).toBeDisabled();
  await item('Copiar compases').click();
  // El cursor queda donde fue el clic.
  await expect(editBar(page)).toContainText('Compás 2, tiempo 1');

  await type(page, 'End Control+v');
  await expect(editBar(page)).toContainText('Compás 4, tiempo 1');
  // El tercero sigue vacío, y la canción creció para que cupiera el segundo.
  const pasted = ['3:5/4 3:7/4 r/4 r/4', '4:3/4 r/4 r/4 r/4'];
  expect(read((await download(page)).bytes)).toEqual([...pasted, 'r/1', ...pasted]);

  await button(page, 'Compás').click();
  await expect(page.locator('[popover]:popover-open')).toContainText('Copiado: 2 compases');
  await button(page, 'Pegar en nuevos').click();
  await page.keyboard.press('Escape');
  expect(read((await download(page)).bytes)).toEqual([...pasted, 'r/1', ...pasted, ...pasted]);
  await type(page, 'Control+z Control+z');
  await expect(button(page, 'Deshacer')).toBeDisabled();
  await type(page, 'Home Control+x');
  expect(read((await download(page)).bytes)[1]).toBe(pasted[1]);
  await expect(editBar(page)).toContainText('Compás 1, tiempo 1');
});

test('a song keeps its changes and history while another tab is open', async ({ page }) => {
  await open(page);
  await type(page, 'Shift+E 1');
  await expect(page.getByText('Editada', { exact: true })).toBeVisible();
  await open(page, SONG.replace(TITLE, 'Otra'), 'Otra');
  await expect(editBar(page)).toBeHidden();
  await expect(page.getByText('Editada', { exact: true })).toBeHidden();
  await tabs(page).getByRole('button', { name: TITLE, exact: true }).click();
  await expect(page.getByRole('heading', { name: TITLE })).toBeVisible();
  await expect(page.getByText('Editada', { exact: true })).toBeVisible();
  await page.keyboard.press('Shift+E');
  await button(page, 'Deshacer').click();
  await expect(page.getByText('Editada', { exact: true })).toBeHidden();
});

test('a second voice is written over the first and a click goes back to it', async ({ page }) => {
  await open(page);
  await type(page, 'Shift+E q');
  await expect(button(page, 'Voz 2')).toHaveAttribute('aria-pressed', 'true');
  await expect(editBar(page)).toContainText('Compás 1, tiempo 1');
  await type(page, '- ArrowDown ArrowDown 9 ArrowRight 8');
  await expect(editBar(page).getByRole('button', { name: /falta/ })).toHaveCount(0);
  // La nota de la primera voz, dos cuerdas más arriba y en el tiempo 2.
  await button(page, 'Voz 1').click();
  await type(page, 'Home ArrowRight');
  const mark = await page.locator('.edit-cursor').boundingBox();
  await button(page, 'Voz 2').click();
  if (!mark) throw new Error('Sin cursor');
  await page.mouse.click(mark.x + mark.width / 2, mark.y + mark.height / 2);
  await expect(button(page, 'Voz 1')).toHaveAttribute('aria-pressed', 'true');

  const { bytes } = await download(page);
  expect(read(bytes)[0]).toBe('3:5/4 3:7/4 r/4 r/4');
  const [bar] =
    importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(bytes), new Settings()).tracks[0]
      ?.staves[0]?.bars ?? [];
  expect(bar?.voices[1]?.beats.map((beat) => [beat.notes[0]?.fret, beat.duration])).toEqual([
    [9, 2],
    [8, 2],
  ]);
});

test('some beats are chosen by dragging or with the keyboard, changed together and pasted', async ({
  page,
}) => {
  await open(page);
  await type(page, 'Shift+E Shift+ArrowRight');
  await expect(button(page, '2 tiempos')).toBeVisible();
  await button(page, 'Transponer').click();
  await page.getByRole('button', { name: 'Subir un semitono', exact: true }).click();
  await type(page, 'Escape');
  await expect(button(page, '2 tiempos')).toBeVisible();
  await type(page, 'Control+c Escape');
  await expect(button(page, 'Elegir')).toBeVisible();
  await expect(editBar(page)).toBeVisible();
  await type(page, 'Control+ArrowRight Control+v');
  await expect(editBar(page)).toContainText('Compás 2, tiempo 3');

  // Arrastrar dentro de un compás elige sus tiempos y no el compás.
  const band = page.locator('.edit-chosen').first();
  await type(page, 'Home Shift+ArrowRight');
  const box = await band.boundingBox();
  if (!box) throw new Error('Sin marca');
  await type(page, 'Escape Control+ArrowRight');
  await expect(band).toHaveCount(0);
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 10, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, y, { steps: 5 });
  await page.mouse.move(box.x + box.width - 10, y, { steps: 5 });
  await page.mouse.up();
  await expect(button(page, '2 tiempos')).toBeVisible();
  await type(page, '+ Delete');

  const { bytes } = await download(page);
  expect(read(bytes).slice(0, 2)).toEqual(['r/8 r/8 r/4 r/4', '3:6/4 3:8/4 r/4 r/4']);
});

test('sections, texts and lyrics are written with the mouse and reach the saved file', async ({
  page,
}) => {
  await open(page);
  await type(page, 'Shift+E');
  await button(page, 'Texto').click();
  await button(page, 'Coro').click();
  await page.getByLabel('Texto sobre la nota').click();
  await page.keyboard.type('suave');
  await page.getByLabel('Letra de la estrofa 1').click();
  await page.keyboard.type('can-ción');
  await button(page, 'Estrofa 2').click();
  await page.getByLabel('Letra de la estrofa 2').click();
  await page.keyboard.type('o-tra');
  await page.keyboard.press('Escape');
  await expect(page.locator('.at-surface')).toContainText('ción');
  await expect(page.locator('.at-surface')).toContainText('tra');

  const { bytes } = await download(page);
  const { masterBars, tracks } = importer.ScoreLoader.loadScoreFromBytes(
    new Uint8Array(bytes),
    new Settings(),
  );
  expect(masterBars[0]?.section?.text).toBe('Coro');
  const beats = tracks[0]?.staves[0]?.bars[0]?.voices[0]?.beats ?? [];
  expect(beats[0]?.text).toBe('suave');
  expect(beats.map((beat) => beat.lyrics?.join('/'))).toEqual([
    'can-/o-',
    'ción/tra',
    undefined,
    undefined,
  ]);

  // Los campos de los demás paneles también se escriben con un clic.
  await button(page, 'Compás').click();
  await page.getByLabel('Tempo en negras por minuto').click();
  await page.keyboard.press('Control+a');
  await page.keyboard.type('95');
  await page.keyboard.press('Enter');
  await expect(page.locator('.at-surface')).toContainText('= 95');
});

test('a chord is chosen, written with its drawing and undone', async ({ page }) => {
  await open(page);
  await type(page, 'Shift+E');
  const firstBeat = async () => {
    const { bytes } = await download(page);
    const score = importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(bytes), new Settings());
    return score.tracks[0]?.staves[0]?.bars[0]?.voices[0]?.beats[0];
  };
  await button(page, 'Escribir acorde').click();
  await page
    .getByRole('group', { name: 'Nota del acorde' })
    .getByText('A', { exact: true })
    .click();
  await button(page, 'Am7').click();
  await button(page, 'Am7, x02010').click();
  await page.keyboard.press('Escape');
  // Sobre la nota y, con su dibujo, al inicio de la hoja.
  await expect(page.locator('.at-surface').getByText('Am7', { exact: true })).toHaveCount(2);
  const beat = await firstBeat();
  expect(beat?.chord?.name).toBe('Am7');
  expect(beat?.notes.map((note) => note.fret)).toEqual([0, 1, 0, 2, 0]);

  await page.keyboard.press('Control+z');
  await expect(page.locator('.at-surface').getByText('Am7', { exact: true })).toHaveCount(0);
  const undone = await firstBeat();
  expect([undone?.chord, undone?.notes.length]).toEqual([null, 1]);
});

test('a chord is written as a drop 2, a drop 3 or a drop 2/4', async ({ page }) => {
  await open(page);
  await type(page, 'Shift+E');
  await button(page, 'Escribir acorde').click();
  await page
    .getByRole('group', { name: 'Nota del acorde' })
    .getByText('C', { exact: true })
    .click();
  await button(page, 'C').last().click();
  await button(page, 'Drop 2').click();
  // Con tres notas no hay drops, y lo dice.
  await expect(page.getByText('Los drops llevan cuatro notas')).toBeVisible();
  await button(page, 'Cmaj7').click();
  const shapes = (name: string) =>
    page.getByRole('group', { name: `${name} de Cmaj7` }).getByRole('button');
  await expect(shapes('Drop 2')).toHaveCount(12);
  await button(page, 'Drop 2/4').click();
  await expect(shapes('Drop 2/4')).toHaveCount(8);
  await button(page, 'Drop 3').click();
  await expect(shapes('Drop 3')).toHaveCount(8);
  await button(page, 'Cmaj7, x3x453').click();
  await page.keyboard.press('Escape');
  const { bytes } = await download(page);
  const score = importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(bytes), new Settings());
  const beat = score.tracks[0]?.staves[0]?.bars[0]?.voices[0]?.beats[0];
  expect(beat?.chord?.name).toBe('Cmaj7');
  // Desde la cuerda más grave de las que suenan.
  expect(beat?.notes.map(({ string, fret }) => [string, fret]).sort()).toEqual([
    [2, 3],
    [4, 4],
    [5, 5],
    [6, 3],
  ]);
});

test('the same notes move to other strings, and back with undo', async ({ page }) => {
  await open(page);
  await type(page, 'Shift+E');
  const before = read((await download(page)).bytes);
  await button(page, 'Transponer').click();
  await page.getByLabel('Traste donde tocar').click();
  await page.keyboard.type('9');
  await page.keyboard.press('Enter');
  await button(page, 'Cerca del traste').click();
  await expect(button(page, 'Deshacer')).toBeEnabled();
  await page.keyboard.press('Escape');
  const after = read((await download(page)).bytes);
  expect(after[0]).not.toBe(before[0]);
  expect(after.slice(1)).toEqual(before.slice(1));
  await page.keyboard.press('Control+z');
  expect(read((await download(page)).bytes)).toEqual(before);
});

test('a drum kit is added and written with numbers, pads and clicks', async ({ page }) => {
  await open(page);
  await button(page, 'Agregar instrumento').click();
  await page.getByPlaceholder('Buscar instrumento').fill('bateria');
  await page.keyboard.press('Enter');
  await expect(button(page, 'Batería')).toHaveAttribute('aria-current', 'true');
  const pad = (name: string) => page.getByRole('button', { name });

  await type(page, '1 3');
  await expect(pad('Bombo')).toHaveAttribute('aria-pressed', 'true');
  await expect(pad('Charles cerrado')).toHaveAttribute('aria-pressed', 'true');
  await expect(editBar(page)).toContainText('charles cerrado');
  await page.keyboard.press('ArrowRight');
  await pad('Caja').click();
  await pad('Crash').click();
  // Al golpe de al lado, y Enter escribe el de la línea.
  await page.keyboard.press('Alt+ArrowDown');
  await expect(editBar(page)).toContainText('splash');
  await type(page, 'ArrowRight ArrowDown ArrowDown');
  await expect(editBar(page)).toContainText('Enter u otro clic lo escribe');
  await type(page, 'Enter ArrowRight r');
  await expect(button(page, 'Ligar')).toBeDisabled();

  const { bytes } = await download(page);
  const { tracks } = importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(bytes), new Settings());
  const beats = tracks[1]?.staves[0]?.bars[0]?.voices[0]?.beats ?? [];
  const hits = beats.map((beat) => beat.notes.map((note) => note.realValue).sort((a, b) => a - b));
  expect(hits[0]).toEqual([36, 42]);
  expect(hits[1]).toEqual([38, 55]);
  expect(hits[2]).toHaveLength(1);
  expect(hits[3]).toEqual([]);
  expect(tracks[1]?.playbackInfo.primaryChannel).toBe(9);
});

test('the tuning, the capo, the instrument and the name of the song change and are saved', async ({
  page,
}) => {
  await open(page);
  // Un sonido y una afinación de práctica no tapan los de la canción.
  await button(page, /^Afinación de Guitarra/).click();
  await page
    .getByRole('combobox', { name: 'Afinación' })
    .selectOption({ label: 'Drop D: D A D G B E' });
  await page.keyboard.press('Escape');
  await type(page, 'Shift+E');
  await button(page, 'Ajustar instrumento').click();
  const choose = (name: string, label: string) =>
    page.getByRole('combobox', { name }).selectOption({ label });
  await page.getByRole('radio', { name: 'El sonido' }).check();
  await choose('Afinación', 'Un tono abajo: D G C F A D');
  await expect(button(page, /^Afinación de Guitarra: D G C F A D/)).toBeVisible();
  await button(page, 'Subir la cejilla').click();
  await choose('Instrumento', 'Guitarra distorsionada');
  await page.getByLabel('Nombre').fill('Solo');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('navigation', { name: 'Pistas' })).toContainText('Solo');
  await page.keyboard.press('Escape');

  const { bytes } = await download(page);
  // Un tono abajo son dos trastes más, y la cejilla quita uno.
  expect(read(bytes)[0]).toBe('3:6/4 3:8/4 r/4 r/4');
  const [track] = importer.ScoreLoader.loadScoreFromBytes(
    new Uint8Array(bytes),
    new Settings(),
  ).tracks;
  expect([track?.name, track?.playbackInfo.program, track?.staves[0]?.capo]).toEqual([
    'Solo',
    30,
    1,
  ]);
  for (let i = 0; i < 4; i++) await button(page, 'Deshacer').click();
  await expect(button(page, 'Deshacer')).toBeDisabled();
  await expect(button(page, /^Afinación de Guitarra: E A D G B E/)).toBeVisible();
});

test('a bar that does not add up is marked in red, also while practising', async ({ page }) => {
  const wrong = page.locator('.edit-wrong');
  // Un archivo que solo se practica no se juzga.
  await open(page, `\\title "${TITLE}" . \\track "G" \\staff {tabs} :4 5.3 7.3 8.3 | r.1`);
  await expect(wrong).toHaveCount(0);
  await type(page, 'Shift+E');
  await expect(wrong).toHaveCount(1);
  await expect(editBar(page)).toContainText('Compás 1: falta 1 negra. Agrega notas o un silencio');
  // Un cambio que no lo arregla, y a practicar.
  await type(page, '9 Escape');
  await expect(editBar(page)).toBeHidden();
  await expect(wrong).toHaveCount(1);
  await page.getByRole('button', { name: 'Compás 1: falta 1 negra' }).click();
  await expect(editBar(page)).toContainText('Compás 1, tiempo 4');
  await type(page, 'r');
  await expect(wrong).toHaveCount(0);
  await type(page, 'Escape');
  await expect(page.getByRole('button', { name: /^Compás 1: falta/ })).toBeHidden();
});
