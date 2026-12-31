import { expect, test } from 'vitest';
import { centsFrom, detectPitch, readTuner, SteadyPitch, TUNER_WINDOW } from './tuner';

const RATE = 48000;
/** Una cuerda pulsada: con armónicos a veces más fuertes que la nota misma. */
const wave = (hz: number, harmonics = [1, 0.6, 0.4], rate = RATE) =>
  Float32Array.from({ length: TUNER_WINDOW }, (_, i) =>
    harmonics.reduce(
      (sum, level, n) => sum + 0.1 * level * Math.sin((2 * Math.PI * hz * (n + 1) * i) / rate + n),
      0,
    ),
  );
const guitar = [64, 59, 55, 50, 45, 40];

test('hears every open string within one cent, from a low bass to a high guitar', () => {
  for (const rate of [44100, 48000])
    for (const midi of [22, 23, 28, 33, 40, 45, 50, 55, 59, 64, 69, 76])
      for (const harmonics of [[1], [1, 0.6, 0.4], [0.2, 1, 0.5]]) {
        const hz = 440 * 2 ** ((midi - 69) / 12);
        expect(
          Math.abs(centsFrom(detectPitch(wave(hz, harmonics, rate), rate) ?? 1, midi)),
        ).toBeLessThan(1);
      }
});

test('silence and noise are not notes', () => {
  expect(detectPitch(new Float32Array(TUNER_WINDOW), RATE)).toBeNull();
  let seed = 1;
  const noise = Float32Array.from({ length: TUNER_WINDOW }, () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647 - 0.5;
  });
  expect(detectPitch(noise, RATE)).toBeNull();
});

test('says how far 440 Hz and its neighbours are', () => {
  expect(readTuner(440, [], null)).toEqual({ string: null, target: 69, heard: 69, cents: 0 });
  expect(readTuner(446, [], null).cents).toBe(23);
  expect(readTuner(434, [], null).cents).toBe(-24);
});

test('compares with the nearest string or with the chosen one', () => {
  expect(readTuner(80, guitar, null)).toMatchObject({ string: 5, target: 40, cents: -51 });
  expect(readTuner(80, guitar, 4)).toMatchObject({ string: 4, target: 45, heard: 39 });
  // Drop D: la misma cuerda ahora está aguda.
  expect(readTuner(80, [64, 59, 55, 50, 45, 38], null)).toMatchObject({ target: 38, cents: 149 });
});

test('one wrong reading does not move the needle, another string does', () => {
  const steady = new SteadyPitch();
  for (const hz of [110, 110.1, 110]) steady.add(hz);
  expect(steady.add(112)).toBeCloseTo(110.1, 1);
  expect(steady.add(147)).toBe(147);
});
