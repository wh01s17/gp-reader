import { expect, test } from 'vitest';
import {
  DRUM_ROWS,
  drumAtLine,
  drumBeside,
  drumForKey,
  drumLineBeside,
  drumName,
  drumPads,
  isSameDrum,
} from './drums';

test('every digit writes a different piece, and a click on a line its usual one', () => {
  const keys = [...'1234567890'].map((key) => drumForKey(key)?.name);
  expect(new Set(keys).size).toBe(10);
  expect(keys).not.toContain(undefined);
  expect(keys.slice(0, 3)).toEqual(['Bombo', 'Caja', 'Charles cerrado']);
  expect(drumAtLine(3)?.name).toBe('Caja');
  expect(drumAtLine(-1)?.name).toBe('Charles cerrado');
  expect(drumAtLine(1)).toBeUndefined();
});

test('moving goes through every piece and every line, and stops at the ends', () => {
  const all = DRUM_ROWS.flat();
  const seen = [52];
  for (let next = drumBeside(52, 1); next; next = drumBeside(next.midi, 1)) seen.push(next.midi);
  expect(seen).toHaveLength(all.length);
  expect(drumBeside(52, -1)).toBeNull();
  expect(drumBeside(64, 1)).toBeNull();
  // Entre el charles y el tom agudo hay una línea sin nada.
  expect(drumLineBeside(0, 1)).toBe(2);
  expect(drumLineBeside(2, -1)).toBe(0);
  expect(drumLineBeside(9, 1)).toBeNull();
});

test('a file with other sounds gets a pad for each one it lacks', () => {
  expect(drumPads([35, 38, 42])).toHaveLength(2);
  expect(
    drumPads([35, 64, 63])
      .at(-1)
      ?.map(({ name }) => name),
  ).toEqual(['Conga grave', 'Conga aguda']);
  expect(drumName(35)).toBe('Bombo');
  expect(drumName(30)).toBe('Golpe 30');
});

test('a hi-hat is open or closed, but goes with the snare', () => {
  expect(isSameDrum(42, 46)).toBe(true);
  expect(isSameDrum(40, 37)).toBe(true);
  expect(isSameDrum(42, 38)).toBe(false);
  expect(isSameDrum(36, 35)).toBe(true);
});
