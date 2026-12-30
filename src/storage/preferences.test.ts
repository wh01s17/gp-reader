import { beforeEach, expect, test } from 'vitest';
import { DEFAULT_PREFERENCES, readPreferences, writePreferences } from './preferences';

beforeEach(() => localStorage.clear());

test('restores preferences and repairs damaged values', () => {
  expect(readPreferences()).toEqual(DEFAULT_PREFERENCES);
  const saved = { ...DEFAULT_PREFERENCES, notation: 'both' as const, zoom: 1.3, metronome: true };
  writePreferences(saved);
  expect(readPreferences()).toEqual(saved);
  localStorage.setItem('gp-reader:preferences', '{"notation":"x","zoom":9,"masterVolume":null}');
  expect(readPreferences()).toEqual({ ...DEFAULT_PREFERENCES, zoom: 2 });
  localStorage.setItem('gp-reader:preferences', 'null');
  expect(readPreferences()).toEqual(DEFAULT_PREFERENCES);
});
