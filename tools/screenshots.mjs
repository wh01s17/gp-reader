// Rehace las capturas del README y la vista previa al compartir. Con `pnpm build && pnpm preview` en marcha:
//   node tools/screenshots.mjs [dirección] [home cover practice editing orchestra phone]
// Solo usa música escrita para esto: ninguna tablatura ajena.
import { existsSync } from 'node:fs';
import { chromium } from '@playwright/test';

const url = process.argv[2] ?? 'http://localhost:4173/';
const system = '/usr/bin/chromium';

const HEAD = '\\artist "GP Reader" \\tempo 92 .';
const RIFF = `\\title "Riff en La menor" ${HEAD}
\\track "Guitarra" \\staff {score tabs} \\tuning e4 b3 g3 d3 a2 e2 \\instrument 27
\\ts 4 4 :8 5.4{h} 7.4 5.3{sl} 7.3 :4 5.2{v} 5.1 | :8 0.6{pm} 0.6{pm} 3.6 0.6{pm} 5.6{pm} 0.6{pm} 3.6 2.6 |
:8 8.2{h} 10.2 8.2 7.3 :4 7.3{b (0 4)} 12.3{nh} | (0.5 2.4 2.3 1.2).4{bd dy mf} (3.5 2.4 0.3 1.2).4{bd} (0.5{lr} 2.4{lr} 2.3{lr} 1.2{lr}).2{dy p}`;

/** Cuatro acordes, Sol, Mi menor, Do y Re, repartidos entre las familias. */
const PARTS = [
  ['Flauta', 73, 'g2', ':4 d6 b5 :2 g5 | :4 e6 b5 :2 g5 | :8 g5 a5 b5 c6 :2 e6 | :4 d6 c6 b5 a5'],
  ['Oboe', 68, 'g2', ':2 b4 d5 | :2 b4 e5 | :2 c5 g5 | :4 f#5 e5 :2 d5'],
  ['Clarinete', 71, 'g2', ':1 g4 | :1 g4 | :2 g4 e4 | :1 f#4'],
  ['Trompeta', 56, 'g2', ':1 r | :2 r :4 b4 e5 | :2 e5 c5 | :2 d5 a4'],
  ['Trompa', 60, 'g2', ':1 d4 | :1 e4 | :1 e4 | :2 d4 f#4'],
  [
    'Violín I',
    40,
    'g2',
    ':8 g4 b4 d5 g5 :4 b5 g5 | :8 e4 g4 b4 e5 :4 g5 e5 | :8 c5 e5 g5 c6 :2 e6 | :1 d6',
  ],
  ['Violín II', 40, 'g2', ':2 d4 g4 | :2 e4 b4 | :2 g4 c5 | :2 a4 f#4'],
  ['Viola', 41, 'c3', ':1 b3 | :1 b3 | :1 c4 | :1 a3'],
  ['Violonchelo', 42, 'f4', ':4 g2 d3 :2 b3 | :4 e3 b2 :2 e3 | :4 c3 g2 :2 c3 | :2 d3 a2'],
];
const ORCHESTRA = `\\title "Ocho compases en Sol" ${HEAD} ${PARTS.map(
  ([name, program, clef, bars]) =>
    `\\track "${name}" \\staff {score} \\tuning none \\instrument ${program} \\ts 4 4 \\ks g \\clef ${clef} ${bars} | ${bars}`,
).join('\n')}`;

const browser = await chromium.launch({
  executablePath: existsSync(system) ? system : undefined,
  args: ['--mute-audio'],
});

async function start(width, height, scale = 1.5, phone = false) {
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    isMobile: phone,
    hasTouch: phone,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.goto(url);
  const button = (name) => page.getByRole('button', { name, exact: true });
  return { page, button };
}

async function ready({ page, button }) {
  await button('Reproducir').and(page.locator(':enabled')).waitFor();
  await page.waitForTimeout(1500);
}

async function open(at, name, tex) {
  await at.page
    .getByTestId('file')
    .setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(tex) });
  await ready(at);
}

async function save({ page }, path) {
  await page.mouse.move(700, 5);
  await page.waitForTimeout(500);
  await page.screenshot({ path });
  await page.context().close();
  console.log(path);
}

const shots = {
  async home() {
    const at = await start(1360, 760);
    await at.page.waitForTimeout(6000);
    await save(at, 'docs/inicio.png');
  },
  async cover() {
    const at = await start(1200, 630, 1);
    // Los botones no sirven en una vista previa: queda el nombre, de qué trata y el mástil.
    await at.page.addStyleTag({
      content:
        '.home :is(.bar, .demo, .actions, .hint, .recent) { display: none } .title, .purpose { zoom: 1.2 }',
    });
    await at.page.waitForTimeout(6000);
    await save(at, 'public/portada.png');
  },
  async practice() {
    const at = await start(1440, 850);
    const { page, button } = at;
    await button('Probar con un ejercicio').click();
    await ready(at);
    await button('Escala').click();
    await page.getByLabel('Tónica').selectOption({ label: 'E' });
    await page.getByLabel('Escala', { exact: true }).selectOption({ label: 'Menor natural' });
    await page.keyboard.press('Escape');
    await button('Acorde').click();
    await button('Mapa de la canción').click();
    await page.getByLabel('Primer compás del bucle').fill('5');
    await page.getByLabel('Último compás del bucle').fill('8');
    await page.keyboard.press('Enter');
    for (let i = 0; i < 4; i++) await page.keyboard.press('-');
    await page.keyboard.press('End');
    await save(at, 'docs/captura.png');
  },
  async editing() {
    const at = await start(1440, 850);
    const { page, button } = at;
    await open(at, 'riff.alphatex', RIFF);
    await button('Partitura').click();
    await button('Editar').click();
    await page.locator('.edit-cursor').waitFor();
    for (const key of ['ArrowDown', 'ArrowDown', 'ArrowDown']) await page.keyboard.press(key);
    await save(at, 'docs/edicion.png');
  },
  async orchestra() {
    const at = await start(1440, 850);
    await open(at, 'orquesta.alphatex', ORCHESTRA);
    await at.button('Orquesta').click();
    // Ninguno tiene cuerdas.
    await at.button('Mástil').click();
    await at.page.waitForTimeout(1500);
    await save(at, 'docs/orquesta.png');
  },
  async phone() {
    const at = await start(390, 780, 2, true);
    await open(at, 'riff.alphatex', RIFF);
    await save(at, 'docs/telefono.png');
  },
};

// De a dos: con más, las animaciones se retrasan y el sintetizador tarda en cargar.
const only = process.argv.slice(3);
const queue = Object.entries(shots).filter(([name]) => !only.length || only.includes(name));
await Promise.all(
  [1, 2].map(async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      await next[1]().catch((error) => {
        console.error(`${next[0]}: ${error.message}`);
        process.exitCode = 1;
      });
    }
  }),
);
await browser.close();
