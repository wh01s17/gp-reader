import { expect, test } from 'vitest';
import { toLoadError } from './loadError';

const bytes = (text: string) => new TextEncoder().encode(text);

test('tells a damaged tab from a file of another kind', () => {
  expect(toLoadError(bytes('\x18FICHIER GUITAR PRO v5.10'), null).kind).toBe('corrupt-file');
  expect(toLoadError(bytes('BCFZ....'), null).kind).toBe('corrupt-file');
  expect(toLoadError(bytes('%PDF-1.7'), null).kind).toBe('unsupported-format');
  expect(toLoadError(new Uint8Array(), null).kind).toBe('unsupported-format');
});
