import { expect, test } from 'vitest';
import { DIVIDER, fitsRow, MIN_KEYBOARD, MIN_NECK, splitRow } from './layout';

test('a row keeps the neck and the keyboard readable', () => {
  expect(fitsRow(900)).toBe(false);
  for (const width of [MIN_NECK + DIVIDER + MIN_KEYBOARD, 1100, 1650]) {
    expect(fitsRow(width)).toBe(true);
    for (const share of [0, 0.6, 1]) {
      const neck = splitRow(share, width) * (width - DIVIDER);
      expect(neck).toBeGreaterThanOrEqual(MIN_NECK - 0.01);
      expect(width - DIVIDER - neck).toBeGreaterThanOrEqual(MIN_KEYBOARD - 0.01);
    }
  }
  expect(splitRow(0.6, 1650)).toBe(0.6);
});
