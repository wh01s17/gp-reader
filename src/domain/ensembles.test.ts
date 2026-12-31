import { expect, test } from 'vitest';
import { distinctName, ENSEMBLES, partOf, placeFor } from './ensembles';

test('each instrument is written as musicians expect', () => {
  expect(partOf(41).clefs).toEqual(['c3']);
  expect(partOf(42)).toMatchObject({ name: 'Violonchelo', clefs: ['f4'], sounding: 0 });
  expect(partOf(43)).toMatchObject({ clefs: ['f4'], sounding: -12, tuning: null });
  expect(partOf(0).clefs).toEqual(['g2', 'f4']);
  expect(partOf(72).sounding).toBe(12);
  expect(partOf(25).tuning).toHaveLength(6);
  expect(partOf(33).tuning).toHaveLength(4);
});

test('a new instrument goes to its place in the score', () => {
  const orchestra = ENSEMBLES.orchestra.parts.map((part) => part.program);
  // La segunda flauta, bajo la primera; el arpa, entre los timbales y los violines.
  expect(placeFor(73, orchestra)).toBe(1);
  expect(placeFor(46, orchestra)).toBe(orchestra.indexOf(47) + 1);
  expect(placeFor(43, orchestra)).toBe(orchestra.length);
  expect(placeFor(73, [40, 42])).toBe(0);
  expect(placeFor(40, [25, 33, null])).toBe(2);
});

test('names are not repeated', () => {
  expect(distinctName('Violín', ['Flauta'])).toBe('Violín');
  expect(distinctName('Violín', ['Violín', 'Violín 2'])).toBe('Violín 3');
});
