import { expect, test } from 'vitest';
import {
  accentsOf,
  figureName,
  pulseAt,
  readAccents,
  readSubdivision,
  toggleAccent,
} from './metronome';

const meter = (name: string) => {
  const [numerator = 4, denominator = 4] = name.split('/').map(Number);
  return { numerator, denominator };
};

test('accents the first beat, and every third one in compound meters', () => {
  const usual = {
    '4/4': [0],
    '3/4': [0],
    '3/8': [0],
    '7/8': [0],
    '6/8': [0, 3],
    '12/8': [0, 3, 6, 9],
  };
  for (const [name, beats] of Object.entries(usual))
    expect(accentsOf(meter(name), {})).toEqual(beats);
  expect(accentsOf(meter('6/4'), {})).toEqual([0]);
});

test('each meter keeps its own accents, and the usual ones are not stored', () => {
  const four = toggleAccent(meter('4/4'), {}, 2);
  expect(four).toEqual({ '4/4': [0, 2] });
  const both = toggleAccent(meter('6/8'), four, 3);
  expect(both).toEqual({ '4/4': [0, 2], '6/8': [0] });
  expect(toggleAccent(meter('4/4'), both, 2)).toEqual({ '6/8': [0] });
  expect(accentsOf(meter('4/4'), toggleAccent(meter('4/4'), {}, 0))).toEqual([]);
});

test('names the figure each click falls on', () => {
  const names = (name: string) => ([1, 2, 3, 4] as const).map((n) => figureName(meter(name), n));
  expect(names('4/4')).toEqual(['Negras', 'Corcheas', 'Tresillos', 'Semicorcheas']);
  expect(names('6/8')).toEqual(['Corcheas', 'Semicorcheas', 'Tresillos', 'Fusas']);
  expect(names('2/2')[1]).toBe('Negras');
});

test('ignores stored values that make no sense', () => {
  expect(readSubdivision(3)).toBe(3);
  expect(readSubdivision(7)).toBe(1);
  expect(readAccents(null)).toEqual({});
  expect(readAccents({ '4/4': [0, 2], '3/4': 'x', nope: [1], '5/4': [-1] })).toEqual({
    '4/4': [0, 2],
  });
});

test('the pulse follows the denominator', () => {
  const quarters = { numerator: 4, denominator: 4 };
  expect(pulseAt(3840, 3840, quarters)).toEqual({ beat: 0, left: 1 });
  expect(pulseAt(3840 + 1200, 3840, quarters)).toEqual({ beat: 1, left: 0.75 });
  expect(pulseAt(1200, 0, { numerator: 6, denominator: 8 })).toEqual({ beat: 2, left: 0.5 });
});
