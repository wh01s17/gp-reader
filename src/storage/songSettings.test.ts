import { beforeEach, expect, test } from 'vitest';
import { DEFAULT_TRAINER } from '../domain/trainer';
import { readSongSettings, writeSongSettings } from './songSettings';

beforeEach(() => localStorage.clear());

test('restores what was saved, per song', () => {
  const settings = {
    speed: 0.7,
    track: 1,
    shown: [0, 1],
    orchestra: true,
    arranged: true,
    bar: 5,
    loop: { start: 4, end: 7 },
    loopOn: true,
    scale: { root: 4, id: 'minor' as const },
    trainer: DEFAULT_TRAINER,
    volumes: [1, 0.4],
    balances: [null, 0.25],
    programs: [30, null],
    transpose: -2,
    transposes: [0, 12],
    tunings: [[64, 59, 55, 50, 45, 38], null],
  };
  writeSongSettings('a', settings);
  expect(readSongSettings('a')).toEqual(settings);
  expect(readSongSettings('b').speed).toBeUndefined();
});

test('ignores damaged entries', () => {
  localStorage.setItem('gp-reader:song:a', '{no json');
  expect(readSongSettings('a')).toEqual({});
  localStorage.setItem(
    'gp-reader:song:a',
    '{"speed":99,"track":-1,"loop":{"start":"x"},"loopOn":true}',
  );
  expect(readSongSettings('a')).toEqual({
    speed: 2,
    loop: null,
    loopOn: false,
    orchestra: false,
    arranged: false,
  });
});

test('ignores damaged tunings', () => {
  localStorage.setItem('gp-reader:song:a', '{"tunings":[[64,"x"],7,[300],[43,38]]}');
  expect(readSongSettings('a').tunings).toEqual([null, null, null, [43, 38]]);
});

test('ignores a transposition out of reach', () => {
  localStorage.setItem('gp-reader:song:a', '{"transpose":"x","transposes":[40,null,-3]}');
  expect(readSongSettings('a')).toMatchObject({ transpose: 0, transposes: [12, 0, -3] });
});

test('ignores instruments that do not exist', () => {
  localStorage.setItem('gp-reader:song:a', '{"programs":[24,128,-1,1.5,"x",null]}');
  expect(readSongSettings('a').programs).toEqual([24, null, null, null, null, null]);
});
