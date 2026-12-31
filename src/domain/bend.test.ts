import { expect, test } from 'vitest';
import { bendCurve, movePoint, peakOf, toneName, withPeak } from './bend';

test('a point stays between its neighbours and inside the note', () => {
  const curve = bendCurve('bendRelease');
  expect(movePoint(curve, 1, 90, 4)[1]?.at).toBe(27);
  expect(movePoint(curve, 0, -5, 0)[0]?.at).toBe(0);
  expect(movePoint(curve, 3, 200, 0)[3]?.at).toBe(60);
  expect(movePoint(curve, 3, 47, 1.4)[3]).toEqual({ at: 48, value: 1 });
});

test('the two points of the top move together', () => {
  const moved = movePoint(bendCurve('bendRelease'), 2, 36, 7);
  expect(moved.map(({ value }) => value)).toEqual([0, 7, 7, 0]);
  expect(moved.map(({ at }) => at)).toEqual([0, 15, 36, 45]);
});

test('a bend always goes up', () => {
  const curve = bendCurve('bend', 2);
  expect(movePoint(curve, 1, 15, 0)).toEqual(curve);
  expect(movePoint(curve, 1, 15, 99)[1]?.value).toBe(12);
});

test('another height keeps the shape', () => {
  expect(withPeak(bendCurve('bendRelease'), 8).map(({ value }) => value)).toEqual([0, 8, 8, 0]);
  const partial = [
    { at: 0, value: 6 },
    { at: 30, value: 4 },
  ];
  expect(withPeak(partial, 2).map(({ value }) => value)).toEqual([2, 2]);
  expect(peakOf([])).toBe(0);
});

test('names heights in tones', () => {
  expect([1, 2, 3, 4, 5, 6, 8, 12].map(toneName)).toEqual([
    '¼ tono',
    '½ tono',
    '¾ tono',
    '1 tono',
    '1 ¼ tonos',
    '1 ½ tonos',
    '2 tonos',
    '3 tonos',
  ]);
});
