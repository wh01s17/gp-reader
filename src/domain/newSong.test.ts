import { expect, test } from 'vitest';
import { fifthsOf, keyName, keySignatureText, newSong, untitled, withStyle } from './newSong';

test('jazz comes with swing, and what was chosen by hand stays', () => {
  const jazz = withStyle(newSong(), 'jazz', new Set());
  expect(jazz).toMatchObject({ style: 'jazz', swing: 'eighth', tempo: 140 });
  expect(withStyle(jazz, 'rock', new Set()).swing).toBe('none');
  const straight = withStyle({ ...jazz, swing: 'none' }, 'blues', new Set(['swing'] as const));
  expect(straight).toMatchObject({ style: 'blues', swing: 'none', tempo: 90 });
});

test('songs without a title can be told apart', () => {
  expect(untitled(['Otra'])).toBe('Sin título');
  expect(untitled(['Sin título', 'Sin título 3'])).toBe('Sin título 2');
  expect(untitled(['Sin título', 'Sin título 2'])).toBe('Sin título 3');
});

test('keys are spelled as musicians do', () => {
  expect(keyName({ root: 10, minor: false }, false)).toBe('B♭');
  expect(keyName({ root: 6, minor: true }, true)).toBe('Fa♯');
  expect(keyName({ root: 3, minor: true }, false)).toBe('D♯');
  expect(keyName({ root: 11, minor: false }, true)).toBe('Si');
  expect(fifthsOf({ root: 9, minor: true })).toBe(0);
  expect(keySignatureText({ root: 4, minor: true })).toBe('1 sostenido');
  expect(keySignatureText({ root: 0, minor: true })).toBe('3 bemoles');
  expect(keySignatureText({ root: 0, minor: false })).toBe('Sin alteraciones');
});
