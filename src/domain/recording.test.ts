import { expect, test } from 'vitest';
import { momentText, pointsFrom, shifted } from './recording';

const bars = (...indexes: number[]) =>
  indexes.map((barIndex, i) => ({ barIndex, start: i * 3840, end: (i + 1) * 3840 }));

test('an even tempo needs only its ends, even with a shaky finger', () => {
  const marks = [1000, 3010, 4985, 7020, 9000];
  expect(pointsFrom(marks, bars(0, 1, 2, 3, 4))).toEqual([
    { bar: 0, pass: 0, at: 0, ms: 1000 },
    { bar: 4, pass: 0, at: 0, ms: 9000 },
  ]);
});

test('a change of tempo is kept, and repeats are told apart', () => {
  const points = pointsFrom([0, 2000, 4000, 7000, 10000], bars(0, 1, 0, 1, 2));
  expect(points.map(({ bar, pass, ms }) => [bar, pass, ms])).toEqual([
    [0, 0, 0],
    [0, 1, 4000],
    [2, 0, 10000],
  ]);
});

test('one mark says where it starts, and none says nothing', () => {
  expect(pointsFrom([512.4], bars(0, 1))).toEqual([{ bar: 0, pass: 0, at: 0, ms: 512 }]);
  expect(pointsFrom([], bars(0, 1))).toEqual([]);
  // Más marcas que compases: sobran.
  expect(pointsFrom([0, 1000, 2000], bars(0, 1))).toHaveLength(2);
});

test('everything moves together, never before the start', () => {
  const points = pointsFrom([100, 2100], bars(0, 1));
  expect(shifted(points, -150).map(({ ms }) => ms)).toEqual([0, 1950]);
  expect([momentText(62_350), momentText(-5)]).toEqual(['1:02,3', '0:00,0']);
});
