import { expect, test } from 'vitest';
import {
  fingering,
  keyAlter,
  lineOf,
  midiOf,
  nearestLine,
  spell,
  spellingName,
  stepAt,
} from './staff';

const TREBLE = 4;
const BASS = 3;
const GUITAR = [64, 59, 55, 50, 45, 40];
const name = (value: number, fifths: number, wanted?: number) =>
  spellingName(spell(value, fifths, wanted ?? null), false);

test('pitches are spelled as the key asks, or as wanted', () => {
  expect([name(66, 0), name(66, -1), name(66, 1)]).toEqual(['F♯', 'G♭', 'F♯']);
  expect([name(65, 7), name(71, -7), name(70, -2)]).toEqual(['E♯', 'C♭', 'B♭']);
  expect([name(66, 0, -1), name(60, 0, 1), name(62, 0, 1)]).toEqual(['G♭', 'B♯', 'D']);
  expect([keyAlter(2, 3), keyAlter(2, 0), keyAlter(2, 4), keyAlter(-2, 2)]).toEqual([1, 1, 0, -1]);
  for (let fifths = -7; fifths <= 7; fifths++)
    for (let value = 20; value < 110; value++) expect(midiOf(spell(value, fifths))).toBe(value);
});

test('lines and spaces', () => {
  // Fa5 arriba, Mi4 abajo, Do4 en la primera adicional.
  expect([77, 64, 60].map((v) => lineOf(spell(v, 0).step, TREBLE))).toEqual([0, 8, 10]);
  expect(lineOf(spell(57, 0).step, BASS)).toBe(0);
  expect(midiOf({ step: stepAt(4, TREBLE), alter: 0 })).toBe(71);
  // De Si4: Do está justo arriba, y Mi más cerca hacia arriba que hacia abajo.
  expect([nearestLine(4, TREBLE, 0), nearestLine(4, TREBLE, 2), nearestLine(4, TREBLE, 3)]).toEqual(
    [3, 1, 7],
  );
  expect(nearestLine(4, TREBLE, 6)).toBe(4);
});

test('notes land near the hand', () => {
  expect(fingering(64, GUITAR, 0, 2)).toEqual({ string: 1, fret: 0 });
  expect(fingering(64, GUITAR, 0, 9)).toEqual({ string: 3, fret: 9 });
  expect(fingering(60, GUITAR, 0, 2)).toEqual({ string: 2, fret: 1 });
  expect(fingering(60, GUITAR, 0, 2, [2])).toEqual({ string: 3, fret: 5 });
  expect(fingering(39, GUITAR, 0, 2)).toBeNull();
  expect(fingering(64, GUITAR, 2, 2)).toEqual({ string: 2, fret: 3 });
});
