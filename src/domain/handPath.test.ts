import { expect, test } from 'vitest';
import { handPath, type Moment, type Place } from './handPath';

const GUITAR = [64, 59, 55, 50, 45, 40];
const one = (...midis: number[]): Moment[] => midis.map((midi) => ({ midis: [midi] }));
/** `cuerda:traste`. */
const text = (path: (Place[] | null)[]) =>
  path.map((places) => places?.map(({ string, fret }) => `${string}:${fret}`).join('+') ?? '-');
const sounds = (path: (Place[] | null)[], capo = 0) =>
  path.map((places) => places?.map(({ string, fret }) => (GUITAR[string - 1] ?? 0) + fret + capo));

test('low notes stay near the nut and sound the same', () => {
  const scale = [48, 50, 52, 53, 55, 57, 59, 60];
  const path = handPath(one(...scale), GUITAR, 0);
  expect(text(path)).toEqual(['5:3', '4:0', '4:2', '4:3', '3:0', '3:2', '2:0', '2:1']);
  expect(sounds(path).flat()).toEqual(scale);
});

test('a run stays in one place instead of jumping', () => {
  const scale = [57, 60, 62, 64, 67, 69, 72, 74, 76];
  // La menor pentatónica en la quinta posición de siempre, y una octava más arriba.
  expect(text(handPath(one(45, 48, 50, 52, 55, 57, 60, 62, 64), GUITAR, 0, 5))).toEqual(
    '6:5 6:8 5:5 5:7 4:5 4:7 3:5 3:7 2:5'.split(' '),
  );
  const path = handPath(one(...scale), GUITAR, 0, 7);
  const frets = path.flatMap((places) => places?.map(({ fret }) => fret) ?? []);
  expect([Math.min(...frets), Math.max(...frets)]).toEqual([7, 12]);
});

test('chords fit in one hand, one note per string', () => {
  const chord = [40, 47, 52, 56, 59, 64];
  expect(text(handPath([{ midis: chord }], GUITAR, 0))).toEqual(['6:0+5:2+4:2+3:1+2:0+1:0']);
  const [places] = handPath([{ midis: [60, 64, 67] }], GUITAR, 0, 8);
  const frets = places?.map(({ fret }) => fret) ?? [];
  expect(Math.max(...frets) - Math.min(...frets)).toBeLessThan(5);
  expect(new Set(places?.map(({ string }) => string)).size).toBe(3);
});

test('a tied note keeps its string and a fixed one its place', () => {
  const tied: Moment[] = [{ midis: [64] }, { midis: [64], from: [0] }, { midis: [72], from: [0] }];
  const strings = handPath(tied, GUITAR, 0).map((places) => places?.[0]?.string);
  expect(new Set(strings).size).toBe(1);
  const fixed: Moment[] = [{ midis: [67], fixed: [{ string: 3, fret: 12 }] }];
  expect(text(handPath(fixed, GUITAR, 0))).toEqual(['3:12']);
});

test('what cannot be played is left alone, with a capo too', () => {
  expect(text(handPath([...one(20), ...one(64)], GUITAR, 0))).toEqual(['-', '1:0']);
  expect(handPath([], GUITAR, 0)).toEqual([]);
  expect(handPath([{ midis: [] }], GUITAR, 0)).toEqual([null]);
  const path = handPath(one(45, 47, 50), GUITAR, 3);
  expect(sounds(path, 3).flat()).toEqual([45, 47, 50]);
  expect(path.every((places) => (places?.[0]?.fret ?? -1) >= 0)).toBe(true);
});

test('a long song takes a moment', () => {
  const moments = Array.from({ length: 4000 }, (_, i) => ({
    midis: i % 4 ? [52 + ((i * 7) % 24)] : [48, 52, 55, 60],
  }));
  const start = performance.now();
  handPath(moments, GUITAR, 0);
  expect(performance.now() - start).toBeLessThan(1500);
});
