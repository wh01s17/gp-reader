import { expect, test } from 'vitest';
import { nextStart } from './steps';

const bars = [0, 3840, 7680];

test('moves to the neighbouring start and ignores rounding', () => {
  expect(nextStart(bars, 3840, 1)).toBe(7680);
  expect(nextStart(bars, 3839, 1)).toBe(7680);
  expect(nextStart(bars, 3841, -1)).toBe(0);
  expect(nextStart(bars, 5000, -1)).toBe(3840);
});

test('grace skips a start that was just passed', () => {
  expect(nextStart(bars, 4200, -1, 960)).toBe(0);
  expect(nextStart(bars, 5000, -1, 960)).toBe(3840);
});

test('stays inside the song', () => {
  expect(nextStart(bars, 7680, 1)).toBeUndefined();
  expect(nextStart(bars, 0, -1)).toBe(0);
  expect(nextStart([], 0, -1)).toBeUndefined();
});
