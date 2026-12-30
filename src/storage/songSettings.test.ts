import { beforeEach, expect, test } from 'vitest';
import { DEFAULT_TRAINER } from '../domain/trainer';
import { readSongSettings, writeSongSettings } from './songSettings';

beforeEach(() => localStorage.clear());

test('restores what was saved, per song', () => {
  const settings = {
    speed: 0.7,
    track: 1,
    shown: [0, 1],
    bar: 5,
    loop: { start: 4, end: 7 },
    loopOn: true,
    trainer: DEFAULT_TRAINER,
    volumes: [1, 0.4],
    balances: [null, 0.25],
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
  expect(readSongSettings('a')).toEqual({ speed: 2, loop: null, loopOn: false });
});
