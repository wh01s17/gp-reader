import { expect, test } from 'vitest';
import {
  rangeInSong,
  rangeName,
  type TabView,
  tabAfterClosing,
  tabBeside,
  tabId,
  tabName,
} from './tabs';

const range = { start: 8, end: 11 };
const tabs: TabView[] = ['a', 'b', 'c'].map((id) => ({ id, title: id, range: null }));

test('a song and each of its excerpts are different tabs', () => {
  const ids = [null, range, { start: 8, end: 10 }].map((part) => tabId('song', part));
  expect(new Set(ids).size).toBe(3);
  expect(tabId('song', { ...range })).toBe(ids[1]);
});

test('an excerpt is named after the bars of its song', () => {
  expect(rangeName(range)).toBe('Compases 9 a 12');
  expect(rangeName({ start: 2, end: 2 })).toBe('Compás 3');
  expect(tabName({ id: 'x', title: 'Canon', range })).toBe('Canon (9-12)');
  expect(rangeInSong({ start: 1, end: 2 }, range)).toEqual({ start: 9, end: 10 });
  expect(rangeInSong(range, null)).toEqual(range);
});

test('moving between tabs goes around, and closing one shows its neighbour', () => {
  expect(tabBeside(tabs, 'c', 1)).toBe('a');
  expect(tabBeside(tabs, 'a', -1)).toBe('c');
  expect(tabBeside(tabs.slice(0, 1), 'a', 1)).toBeNull();
  expect(tabAfterClosing(tabs, 'b')).toBe('c');
  expect(tabAfterClosing(tabs, 'c')).toBe('b');
  expect(tabAfterClosing(tabs.slice(0, 1), 'a')).toBeNull();
});
