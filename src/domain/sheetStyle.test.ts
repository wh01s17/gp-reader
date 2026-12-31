import { expect, test } from 'vitest';
import { fontsOf, HAND_FAMILY, type SheetStyle } from './sheetStyle';

const style = (change: Partial<SheetStyle> = {}): SheetStyle => ({
  musicFont: 'bravura',
  tabDigits: 'plain',
  tabRhythm: 'auto',
  noteSpacing: 'normal',
  ...change,
});

test('loads only the fonts a style draws with', () => {
  expect(fontsOf(style())).toEqual(['Sheet Bravura']);
  expect(fontsOf(style({ musicFont: 'leland' }))).toEqual(['Sheet Leland']);
  expect(fontsOf(style({ tabDigits: 'hand' }))).toEqual(['Sheet Bravura', HAND_FAMILY]);
});

test('a handwritten music font brings handwritten texts', () => {
  expect(fontsOf(style({ musicFont: 'petaluma' }))).toContain(HAND_FAMILY);
  expect(fontsOf(style({ musicFont: 'musejazz' }))).toContain(HAND_FAMILY);
});
