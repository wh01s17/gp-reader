import { expect, test } from 'vitest';
import { presetsFor, tuningChange } from './tunings';

const guitar = [64, 59, 55, 50, 45, 40];

test('offers only tunings the instrument can take', () => {
  const names = (tuning: number[]) => presetsFor(tuning).map((p) => p.name);
  expect(names(guitar)).toContain('Drop D');
  expect(names([43, 38, 33, 28])).toEqual([
    'Estándar',
    'Medio tono abajo',
    'Un tono abajo',
    'Drop D',
    'Drop C',
  ]);
  expect(names([69, 64, 60, 67])).toEqual(['Estándar']);
  expect(names([60, 60])).toEqual([]);
});

test('drop D lowers only the sixth string', () => {
  const drop = presetsFor(guitar).find((p) => p.name === 'Drop D')?.strings ?? [];
  expect(drop.map((midi, i) => midi - (guitar[i] ?? 0))).toEqual([0, 0, 0, 0, 0, -2]);
});

test('the tuning of the file is no change, and a wrong one is ignored', () => {
  expect(tuningChange(guitar, [...guitar])).toBeNull();
  expect(tuningChange(guitar, [64, 59])).toBeNull();
  expect(tuningChange(guitar, null)).toBeNull();
  expect(tuningChange([64, 59], [90, 59])).toEqual([76, 59]);
});
