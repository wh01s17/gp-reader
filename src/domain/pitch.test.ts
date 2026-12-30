import { expect, test } from 'vitest';
import { tuningLabel } from './pitch';

test('names tunings from the lowest string', () => {
  expect(tuningLabel([64, 59, 55, 50, 45, 40])).toBe('E A D G B E');
  expect(tuningLabel([64, 59, 55, 50, 45, 38])).toBe('D A D G B E');
  expect(tuningLabel([43, 38, 33, 28])).toBe('E A D G');
});
