import { expect, test } from 'vitest';
import { describeWrongBar, FretTyping, stepDuration } from './editing';

test('two quick digits make one fret', () => {
  const typing = new FretTyping();
  expect(typing.type(1, 'a', 0)).toEqual({ fret: 1, joined: false });
  expect(typing.type(2, 'a', 300)).toEqual({ fret: 12, joined: true });
  expect(typing.type(3, 'a', 600)).toEqual({ fret: 3, joined: false });
});

test('slow digits, another place, a zero or too high a fret start over', () => {
  const typing = new FretTyping();
  typing.type(1, 'a', 0);
  expect(typing.type(2, 'a', 1000).fret).toBe(2);
  expect(typing.type(1, 'b', 1100).joined).toBe(false);
  typing.type(0, 'b', 5000);
  expect(typing.type(5, 'b', 5100)).toEqual({ fret: 5, joined: false });
  expect(typing.type(9, 'b', 5200)).toEqual({ fret: 9, joined: false });
  typing.type(1, 'b', 9000);
  typing.reset();
  expect(typing.type(2, 'b', 9100).fret).toBe(2);
});

test('durations step without leaving the list', () => {
  expect(stepDuration(4, 1)).toBe(8);
  expect(stepDuration(4, -1)).toBe(2);
  expect(stepDuration(64, 1)).toBe(64);
  expect(stepDuration(1, -1)).toBe(1);
});

test('a wrong bar says what it has and what it needs', () => {
  expect(describeWrongBar({ bar: 4, has: 3.5, needs: 4 })).toBe(
    'Falta música en el compás 5: tiene 3,5 de 4 negras',
  );
  expect(describeWrongBar({ bar: 0, has: 5, needs: 4 })).toContain('Sobra');
});
