import { expect, test } from 'vitest';
import { nextSection, sectionAt } from './sections';
import { amplify, toPcm16, wavHeader } from './wav';

const sections = [
  { name: 'Verso', start: 4, end: 11 },
  { name: 'Coro', start: 12, end: 19 },
];

test('finds the current section and the ones around it', () => {
  expect(sectionAt(sections, 2)).toBeUndefined();
  expect(sectionAt(sections, 11)?.name).toBe('Verso');
  expect(nextSection(sections, 0, 1)?.name).toBe('Verso');
  expect(nextSection(sections, 12, 1)).toBeUndefined();
  expect(nextSection(sections, 14, -1)?.name).toBe('Coro');
  expect(nextSection(sections, 12, -1)?.name).toBe('Verso');
  expect(nextSection(sections, 4, -1)).toBeUndefined();
});

test('raises exported audio by the gain or as far as its loudest peak allows', () => {
  const quiet = [new Int16Array([100, -200]), new Int16Array([0, 50])];
  amplify(quiet, 6);
  expect(quiet.map((part) => [...part])).toEqual([
    [600, -1200],
    [0, 300],
  ]);
  const loud = [new Int16Array([1000]), new Int16Array([-16000])];
  amplify(loud, 6);
  expect(loud[1]?.[0]).toBe(-31784);
  expect(loud[0]?.[0]).toBe(1986);
  const full = [new Int16Array([32767, -5])];
  amplify(full, 6);
  expect([...(full[0] ?? [])]).toEqual([32767, -5]);
  const silence = [new Int16Array(3)];
  amplify(silence, 6);
  expect([...(silence[0] ?? [])]).toEqual([0, 0, 0]);
});

test('writes a stereo 16-bit WAV and clips instead of wrapping', () => {
  expect([...toPcm16(new Float32Array([0, 1, -1, 1.5, -3]))]).toEqual([
    0, 32767, -32767, 32767, -32767,
  ]);
  const view = new DataView(wavHeader(400, 44100));
  expect(view.byteLength).toBe(44);
  expect(view.getUint32(4, true)).toBe(436);
  expect(view.getUint32(24, true)).toBe(44100);
  expect(view.getUint32(28, true)).toBe(176400);
  expect(view.getUint32(40, true)).toBe(400);
});
