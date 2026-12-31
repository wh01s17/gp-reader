import { expect, test } from 'vitest';
import { describeWrongBar, FretTyping, positionFor, stepDuration } from './editing';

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

test('a wrong bar says what is missing or left over', () => {
  const wrong = (has: number, needs: number, voice = 0) =>
    describeWrongBar({ track: 0, staff: 0, bar: 4, voice, has, needs });
  expect(wrong(3, 4, 1)).toContain('Compás 5, voz 2: falta 1 negra');
  expect(wrong(3, 4)).toBe('Compás 5: falta 1 negra. Agrega notas o un silencio');
  expect(wrong(3.5, 4)).toContain('falta 1 corchea');
  expect(wrong(2.5, 4)).toContain('faltan 3 corcheas');
  expect(wrong(2, 4)).toContain('faltan 2 negras');
  expect(wrong(4.25, 4)).toBe('Compás 5: sobra 1 semicorchea');
  expect(wrong(3 + 2 / 3, 4)).toContain('0,33 negras');
});

test('a pitch goes to the free string closest to the cursor', () => {
  const guitar = [64, 59, 55, 50, 45, 40];
  expect(positionFor(64, guitar, 0, 1)).toEqual({ string: 1, fret: 0 });
  expect(positionFor(64, guitar, 0, 1, [1])).toEqual({ string: 2, fret: 5 });
  expect(positionFor(64, guitar, 0, 3)).toEqual({ string: 3, fret: 9 });
  expect(positionFor(45, guitar, 2, 3)).toEqual({ string: 6, fret: 3 });
  expect(positionFor(30, guitar, 0, 3)).toBeNull();
});
