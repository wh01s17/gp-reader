import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
/** Canciones en silencio: solo se oyen los clics. */
const FOUR = '\\tempo 120 . \\track "A" :4 r r r r | r r r r | r r r r | r r r r';
const SIX =
  '\\tempo 120 . \\track "A" \\ts 6 8 :8 r r r r r r | r r r r r r | r r r r r r | r r r r r r';

/** Graba lo que va a los parlantes, reducido a un pico cada 128 muestras. */
async function record(page: Page) {
  await page.addInitScript(() => {
    const peaks: number[] = [];
    const tape = { peaks, step: 0 };
    Object.assign(window, { tape });
    const connect = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (this: AudioNode, ...args: unknown[]) {
      if (args[0] instanceof AudioDestinationNode && !(this instanceof ScriptProcessorNode)) {
        const tap = this.context.createScriptProcessor(8192, 2, 1);
        tape.step = 128 / this.context.sampleRate;
        tap.onaudioprocess = ({ inputBuffer }) => {
          const samples = inputBuffer.getChannelData(0);
          for (let i = 0; i < samples.length; i += 128)
            peaks.push(samples.subarray(i, i + 128).reduce((p, s) => Math.max(p, Math.abs(s)), 0));
        };
        (connect as (node: AudioNode) => AudioNode).call(this, tap);
        (connect as (node: AudioNode) => AudioNode).call(tap, this.context.destination);
      }
      return (connect as (...a: unknown[]) => AudioNode).apply(this, args);
    } as typeof connect;
  });
}

/** Los clics grabados en ese rato: cuándo empieza cada uno, en segundos, y con qué fuerza. */
async function listen(page: Page, ms: number) {
  await page.evaluate(() => {
    (window as unknown as { tape: { peaks: number[] } }).tape.peaks.length = 0;
  });
  await page.waitForTimeout(ms);
  const { peaks, step } = await page.evaluate(
    () => (window as unknown as { tape: { peaks: number[]; step: number } }).tape,
  );
  const clicks: { at: number; peak: number }[] = [];
  const quiet = Math.round(0.05 / step);
  for (let i = 1; i < peaks.length - quiet; i++) {
    const last = clicks.at(-1);
    if ((peaks[i] ?? 0) < 0.008 || (last && i * step - last.at < 0.05)) continue;
    clicks.push({ at: i * step, peak: Math.max(...peaks.slice(i, i + quiet)) });
  }
  return clicks;
}
type Clicks = Awaited<ReturnType<typeof listen>>;

function expectEvery(clicks: Clicks, seconds: number) {
  expect(clicks.length).toBeGreaterThan(4);
  // El primero pudo empezar antes de grabar.
  const gaps = clicks.slice(2).map(({ at }, i) => at - (clicks[i + 1]?.at ?? 0));
  for (const gap of gaps) expect(Math.abs(gap - seconds)).toBeLessThan(0.012);
}
/** 3 acento, 2 pulso, 1 subdivisión, según lo fuerte que suena cada uno. */
const levels = (clicks: Clicks) => {
  const top = Math.max(...clicks.map(({ peak }) => peak));
  return clicks
    .slice(1)
    .map(({ peak }) => (peak > top * 0.75 ? 3 : peak > top * 0.375 ? 2 : 1))
    .join('');
};

async function open(page: Page, tex: string) {
  await page.goto('/');
  await page
    .getByTestId('file')
    .setInputFiles({ name: 'clics.alphatex', mimeType: 'text/plain', buffer: Buffer.from(tex) });
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}
const options = (page: Page) => button(page, 'Subdivisión y acentos del metrónomo').click();
const wholeLoop = async (page: Page) => {
  await page.getByLabel('Último compás del bucle').fill('2');
  await page.getByLabel('Último compás del bucle').press('Enter');
};

test('subdivides 4/4 with accents, around the loop and at another speed', async ({ page }) => {
  await record(page);
  await open(page, FOUR);
  await wholeLoop(page);
  await options(page);
  await page.getByRole('radio', { name: 'Corcheas', exact: true }).check();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Metrónomo')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Reproducir').click();
  await page.waitForTimeout(700);
  // Dos compases duran 4 s: hay al menos una vuelta entera.
  const clicks = await listen(page, 6500);
  expectEvery(clicks, 0.25);
  expect('31212121'.repeat(4)).toContain(levels(clicks));

  for (let i = 0; i < 10; i++) await page.keyboard.press('-');
  await page.waitForTimeout(700);
  expectEvery(await listen(page, 3500), 0.5);
});

test('6/8 is felt in two, and accents can be chosen while it plays', async ({ page }) => {
  await record(page);
  await open(page, SIX);
  await wholeLoop(page);
  await button(page, 'Metrónomo').click();
  await button(page, 'Reproducir').click();
  await page.waitForTimeout(700);
  const usual = await listen(page, 4500);
  expectEvery(usual, 0.25);
  expect('322'.repeat(9)).toContain(levels(usual));

  await options(page);
  await expect(page.getByText('Acentos en 6/8')).toBeVisible();
  await button(page, 'Acento en el pulso 4').click();
  await button(page, 'Acento en el pulso 5').click();
  await page.waitForTimeout(700);
  await expect(button(page, 'Pausar')).toBeVisible();
  const chosen = await listen(page, 4500);
  expectEvery(chosen, 0.25);
  expect('322232'.repeat(5)).toContain(levels(chosen));

  // Se recuerda, también en otra visita.
  await open(page, SIX);
  await options(page);
  await expect(button(page, 'Acento en el pulso 5')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Acento en el pulso 4')).toHaveAttribute('aria-pressed', 'false');
});

test('the count-in stays one bar and leads into the subdivisions', async ({ page }) => {
  await record(page);
  await open(page, FOUR);
  await options(page);
  await page.getByRole('radio', { name: 'Corcheas', exact: true }).check();
  await page.keyboard.press('Escape');
  await button(page, 'Cuenta').click();
  const heard = listen(page, 5000);
  await button(page, 'Reproducir').click();
  const at = (await heard).map((click) => click.at);
  const gaps = at.slice(1).map((time, i) => Math.round((time - (at[i] ?? 0)) * 100) / 100);
  // Cuatro pulsos de cuenta, y desde ahí corcheas.
  for (const gap of gaps.slice(0, 4)) expect(gap).toBeCloseTo(0.5, 1);
  for (const gap of gaps.slice(4)) expect(gap).toBeCloseTo(0.25, 1);
  expect(gaps.length).toBeGreaterThan(8);
});

test('the pendulum swings with the beat while the metronome is on', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Probar con un ejercicio').click();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
  /** Cuántas veces cambia de sentido en ese tiempo. */
  const turns = (ms: number) =>
    page.getByTestId('pendulum').evaluate(async (arm, time) => {
      const angle = () => {
        const { a, b } = (arm as SVGGraphicsElement).transform.baseVal.consolidate()?.matrix ?? {
          a: 1,
          b: 0,
        };
        return Math.atan2(b, a);
      };
      let count = 0;
      let last = angle();
      let direction = 0;
      const end = performance.now() + time;
      while (performance.now() < end) {
        await new Promise(requestAnimationFrame);
        const now = angle();
        const going = Math.abs(now - last) < 1e-4 ? direction : Math.sign(now - last);
        if (direction && going !== direction) count++;
        direction = going;
        last = now;
      }
      return count;
    }, ms);
  expect(await turns(400)).toBe(0);
  await button(page, 'Metrónomo').click();
  // En pausa también se mueve, al tempo de la canción.
  expect(await turns(2500)).toBeGreaterThanOrEqual(2);
  await button(page, 'Reproducir').click();
  expect(await turns(2500)).toBeGreaterThanOrEqual(2);
  await button(page, 'Metrónomo').click();
  await page.waitForTimeout(400);
  expect(await turns(400)).toBe(0);
});

test('accents answer to every click, also when they go back to the usual ones', async ({
  page,
}) => {
  await open(page, SIX);
  await options(page);
  const shown = () =>
    page
      .getByRole('button', { name: /^Acento en el pulso/ })
      .evaluateAll((all) => all.map((b) => Number(b.getAttribute('aria-pressed') === 'true')));
  const expected = [1, 0, 0, 1, 0, 0];
  await expect.poll(shown).toEqual(expected);
  for (const pulse of [4, 4, 1, 2, 2, 1, 6, 4, 6, 4, 1, 4, 4, 1]) {
    await button(page, `Acento en el pulso ${pulse}`).click();
    expected[pulse - 1] = 1 - (expected[pulse - 1] ?? 0);
    expect(await shown(), `tras el pulso ${pulse}`).toEqual(expected);
  }
  // De vuelta en los habituales, también en otra visita.
  await open(page, SIX);
  await options(page);
  await expect.poll(shown).toEqual([1, 0, 0, 1, 0, 0]);
});
