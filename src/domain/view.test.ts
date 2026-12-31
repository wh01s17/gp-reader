import { expect, test } from 'vitest';
import { clampVolume, clampZoom, stepUiSize, stepZoom, toggleNotation } from './view';

test('the sheet always shows at least one notation', () => {
  expect(toggleNotation('tab', 'score')).toBe('both');
  expect(toggleNotation('both', 'tab')).toBe('score');
  expect(toggleNotation('tab', 'tab')).toBe('score');
  expect(toggleNotation('score', 'score')).toBe('tab');
});

test('zoom steps stay clean and inside the limits', () => {
  expect(stepZoom(1.1, 1)).toBe(1.2);
  expect(stepZoom(2, 1)).toBe(2);
  expect(stepZoom(0.5, -1)).toBe(0.5);
  expect(clampZoom(Number.NaN)).toBe(1);
});

test('the interface size stays readable and inside the window', () => {
  expect(stepUiSize(1, 1)).toBe(1.1);
  expect(stepUiSize(1.5, 1)).toBe(1.5);
  expect(stepUiSize(0.8, -1)).toBe(0.8);
});

test('volume stays between silence and the level of the song', () => {
  expect(clampVolume(-1)).toBe(0);
  expect(clampVolume(3)).toBe(1);
});
