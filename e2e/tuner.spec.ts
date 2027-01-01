import { expect, type Page, test } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const tuner = (page: Page) => page.getByRole('dialog', { name: 'Afinador' });
const verdict = (page: Page) => tuner(page).getByRole('status');
const cents = (page: Page) => page.getByTestId('tuner-cents');

interface FakeMicrophone {
  hz: (hz: number) => void;
  live: () => number;
  deny: boolean;
  unplug: () => void;
}
declare global {
  interface Window {
    mic: FakeMicrophone;
  }
}

/** Un micrófono que oye la frecuencia que se le pida; 0 es silencio. */
async function fakeMicrophone(page: Page) {
  await page.addInitScript(() => {
    const tracks: MediaStreamTrack[] = [];
    // Firefox no entrega a una pista los eventos que no lanza él mismo.
    let ended: (() => void) | undefined;
    const listen = MediaStreamTrack.prototype.addEventListener;
    MediaStreamTrack.prototype.addEventListener = function (...args: unknown[]) {
      if (args[0] === 'ended') ended = args[1] as () => void;
      return (listen as (...a: unknown[]) => void).apply(this, args);
    };
    let oscillator: OscillatorNode;
    let gain: GainNode;
    window.mic = {
      deny: false,
      hz: (hz) => {
        gain.gain.value = hz ? 0.2 : 0;
        if (hz) oscillator.frequency.value = hz;
      },
      live: () => tracks.filter((track) => track.readyState === 'live').length,
      unplug: () => ended?.(),
    };
    navigator.mediaDevices.getUserMedia = async () => {
      if (window.mic.deny) throw new DOMException('no', 'NotAllowedError');
      const context = new AudioContext();
      oscillator = new OscillatorNode(context, { type: 'sawtooth' });
      gain = new GainNode(context, { gain: 0 });
      const out = context.createMediaStreamDestination();
      oscillator.connect(gain).connect(out);
      oscillator.start();
      tracks.push(...out.stream.getTracks());
      return out.stream;
    };
  });
}
const play = (page: Page, hz: number) => page.evaluate((value) => window.mic.hz(value), hz);
const live = (page: Page) => page.evaluate(() => window.mic.live());

async function open(page: Page) {
  await fakeMicrophone(page);
  await page.goto('/');
  await button(page, 'Probar con un ejercicio').click();
  await expect(button(page, 'Reproducir')).toBeEnabled({ timeout: 15_000 });
}

test('says which string sounds, how far it is and when it is in tune', async ({ page }) => {
  await open(page);
  await button(page, 'Reproducir').click();
  await expect(button(page, 'Pausar')).toBeVisible();
  await page.keyboard.press('t');
  await expect(verdict(page)).toHaveText('Toca una cuerda');
  // La canción se calla: el micrófono también la oiría.
  await expect(page.locator('[aria-label=Reproducir]')).toHaveCount(1);

  // La quinta, La de 110 Hz.
  await play(page, 108);
  await expect(verdict(page)).toHaveText('Sube');
  await expect(page.getByTestId('tuner-note')).toHaveText('A');
  await expect(cents(page)).toHaveText(/^−3[12] cents$/);
  await play(page, 112);
  await expect(verdict(page)).toHaveText('Baja');
  await expect(cents(page)).toHaveText(/^\+3[12] cents$/);
  await play(page, 110);
  await expect(verdict(page)).toHaveText('Afinada');
  await expect(button(page, 'Cuerda 5: A, afinada')).toBeVisible();

  await play(page, 0);
  await expect(verdict(page)).toHaveText('Toca una cuerda');

  // Fijada la sexta, se compara con ella aunque suene otra.
  await button(page, 'Cuerda 6: E').click();
  await play(page, 110);
  await expect(page.getByTestId('tuner-note')).toHaveText('E');
  await expect(verdict(page)).toHaveText('Baja');
  await expect(tuner(page).getByText('Suena A2')).toBeVisible();

  expect(await live(page)).toBe(1);
  await button(page, 'Cerrar').click();
  await expect.poll(() => live(page)).toBe(0);
});

test('needle and strings fit together on a phone on its side', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await open(page);
  await page.keyboard.press('t');
  await expect(verdict(page)).toHaveText('Toca una cuerda');
  await play(page, 108);
  await expect(verdict(page)).toHaveText('Sube');
  await expect(page.getByTestId('tuner-note')).toBeInViewport({ ratio: 1 });
  await expect(button(page, 'Cuerda 5: A')).toBeInViewport({ ratio: 1 });
});

test('opens from the settings', async ({ page }) => {
  await open(page);
  await button(page, 'Ajustes').click();
  await button(page, 'Afinador').click();
  await expect(verdict(page)).toHaveText('Toca una cuerda');
  await expect(button(page, 'Afinador')).toBeHidden();
});

test('uses the tuning of the track', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: /^Afinación de Guitarra/ }).click();
  await button(page, 'Bajar la cuerda 6').click();
  await button(page, 'Bajar la cuerda 6').click();
  await button(page, 'Afinar con el micrófono').click();
  await expect(verdict(page)).toHaveText('Toca una cuerda');
  await play(page, 73.42);
  await expect(button(page, 'Cuerda 6: D, afinada')).toBeVisible();
  // Con Escape también se apaga.
  await page.keyboard.press('Escape');
  await expect(tuner(page)).toBeHidden();
  await expect.poll(() => live(page)).toBe(0);
});

test('without permission it explains how to get it back, and practice goes on', async ({
  page,
}) => {
  await open(page);
  await page.evaluate(() => {
    window.mic.deny = true;
  });
  await page.keyboard.press('t');
  await expect(tuner(page).getByRole('alert')).toContainText('bloqueado el micrófono');
  await page.evaluate(() => {
    window.mic.deny = false;
  });
  await button(page, 'Volver a intentar').click();
  await expect(verdict(page)).toHaveText('Toca una cuerda');
  await page.evaluate(() => window.mic.unplug());
  await expect(tuner(page).getByRole('alert')).toContainText('dejó de responder');
  expect(await live(page)).toBe(0);

  await page.keyboard.press('Escape');
  await expect(tuner(page)).toBeHidden();
  await button(page, 'Reproducir').click();
  await expect(button(page, 'Pausar')).toBeVisible();
});
