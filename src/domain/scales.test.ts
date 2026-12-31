import { expect, test } from 'vitest';
import { inScale, intervalLabel, intervalName, readScale, SCALE_IDS, SCALES } from './scales';

const notesOf = (root: number, id: (typeof SCALE_IDS)[number]) =>
  Array.from({ length: 12 }, (_, i) => 60 + i).filter((midi) => inScale(midi, { root, id }));

test('C major has the white keys, and A minor the same ones', () => {
  expect(notesOf(0, 'major')).toEqual([60, 62, 64, 65, 67, 69, 71]);
  expect(notesOf(9, 'minor')).toEqual(notesOf(0, 'major'));
  expect(notesOf(9, 'pentatonic-minor')).toEqual([60, 62, 64, 67, 69]);
});

test('every scale starts on its root and climbs inside one octave', () => {
  for (const id of SCALE_IDS) {
    const { steps } = SCALES[id];
    expect(steps[0]).toBe(0);
    expect([...new Set(steps)].sort((a, b) => a - b)).toEqual([...steps]);
    expect(steps.at(-1)).toBeLessThan(12);
  }
});

test('tells a minor third from a major one in any octave', () => {
  expect(intervalLabel(64, 0)).toBe('3');
  expect(intervalName(40, 0)).toBe('tercera mayor');
  expect(intervalName(63, 0)).toBe('tercera menor');
  expect(intervalName(67, 0)).toBe('quinta justa');
  expect(intervalLabel(36, 9)).toBe('♭3');
});

test('ignores a damaged choice', () => {
  expect(readScale({ root: 4, id: 'blues' })).toEqual({ root: 4, id: 'blues' });
  for (const raw of [null, 7, {}, { root: 12, id: 'major' }, { root: 1, id: 'toString' }])
    expect(readScale(raw)).toBeNull();
});
