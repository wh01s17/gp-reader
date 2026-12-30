import { expect, test } from 'vitest';
import { toLoadError } from './loadError';

const bytes = (text: string) => new TextEncoder().encode(text);

test('tells a damaged tab from a file of another kind', () => {
  expect(toLoadError(bytes('\x18FICHIER GUITAR PRO v5.10'), null).kind).toBe('corrupt-file');
  expect(toLoadError(bytes('BCFZ....'), null).kind).toBe('corrupt-file');
  expect(toLoadError(bytes('%PDF-1.7'), null).kind).toBe('unsupported-format');
  expect(toLoadError(new Uint8Array(), null).kind).toBe('unsupported-format');
});

test('points to the way out for files it knows but cannot open', () => {
  const protectedTef = new Error('Protected TablEdit files are not supported');
  expect(toLoadError(bytes('MThd....'), protectedTef).message).toContain('MIDI');
  expect(toLoadError(bytes('PK....score.mscx....'), null).message).toContain('MusicXML');
  expect(toLoadError(bytes('....'), protectedTef).message).toContain('protegido');
  expect(toLoadError(bytes('%PDF-1.7'), protectedTef).message).toContain('Sirven los de');
});

test('a cut MusicXML is damaged, any other XML is of another kind', () => {
  expect(toLoadError(bytes('<?xml version="1.0"?><score-partwise><part'), null).kind).toBe(
    'corrupt-file',
  );
  expect(toLoadError(bytes('<?xml version="1.0"?><svg/>'), null).kind).toBe('unsupported-format');
});
