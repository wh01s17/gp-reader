import { expect, test } from 'vitest';
import { findScales, shareText } from './scaleFinder';

/** Notas de Do (0) a Si (11), todas igual de largas; la última es donde termina. */
const heard = (...pitches: number[]) => {
  const time = Array(12).fill(0);
  for (const pitch of pitches) time[pitch]++;
  return { time, last: pitches.at(-1) ?? null };
};
const best = (...pitches: number[]) => {
  const [first] = findScales(heard(...pitches));
  return first && `${first.root} ${first.id}`;
};

test('the resting note tells relative scales apart', () => {
  expect(best(0, 2, 4, 5, 7, 9, 11, 0)).toBe('0 major');
  expect(best(9, 11, 0, 2, 4, 5, 7, 9)).toBe('9 minor');
  expect(best(2, 4, 5, 7, 9, 11, 0, 2, 2)).toBe('2 dorian');
});

test('few notes are a pentatonic, and the blue note a blues', () => {
  expect(best(9, 0, 2, 4, 7, 9)).toBe('9 pentatonic-minor');
  expect(best(7, 9, 11, 2, 4, 7)).toBe('7 pentatonic-major');
  expect(best(9, 0, 2, 3, 4, 7, 9)).toBe('9 blues');
  expect(best(9, 11, 0, 2, 4, 5, 8, 9)).toBe('9 harmonic-minor');
});

test('a passing note does not hide the scale, and says how much fits', () => {
  const [first] = findScales(heard(0, 0, 2, 2, 4, 4, 5, 5, 7, 7, 7, 9, 11, 11, 6, 0));
  expect(first).toMatchObject({ root: 0, id: 'major' });
  expect(first?.share).toBeCloseTo(15 / 16);
  expect([shareText(1), shareText(0.999), shareText(15 / 16)]).toEqual([
    'Todas las notas',
    '99 % de las notas',
    '94 % de las notas',
  ]);
});

test('two notes or none are not a scale', () => {
  expect(findScales(heard())).toEqual([]);
  expect(findScales(heard(0, 7))).toEqual([]);
});
