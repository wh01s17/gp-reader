import { describe, expect, test } from 'vitest';
import { fretAt, fretCenter, fretMarkers, fretWire } from './fretboard';
import { findInstruments, instrumentIcon, instrumentName } from './instruments';
import { fitRange, isBlackKey, keyboardLayout } from './keyboard';
import { pitchName, pitchNameWithOctave, tuningLabel } from './pitch';

describe('fretboard', () => {
  test('frets go from the nut to the end and get narrower', () => {
    expect(fretWire(0, 24)).toBe(0);
    expect(fretWire(24, 24)).toBe(1);
    const width = (fret: number) => fretWire(fret, 24) - fretWire(fret - 1, 24);
    expect(width(1)).toBeGreaterThan(width(12));
    expect(width(12)).toBeGreaterThan(width(24));
  });

  test('every finger position maps back to its fret', () => {
    for (const frets of [24, 27])
      for (let fret = 1; fret <= frets; fret++)
        expect(fretAt(fretCenter(fret, frets), frets)).toBe(fret);
    expect(fretAt(-0.02, 24)).toBe(0);
    expect(fretAt(2, 24)).toBe(24);
  });

  test('markers repeat every octave', () => {
    expect(fretMarkers(24).map((m) => m.fret)).toEqual([3, 5, 7, 9, 12, 15, 17, 19, 21, 24]);
    expect(
      fretMarkers(27)
        .filter((m) => m.double)
        .map((m) => m.fret),
    ).toEqual([12, 24]);
  });
});

describe('keyboard', () => {
  test('88 keys, 52 of them white', () => {
    const { keys, whites } = keyboardLayout(21, 108);
    expect(keys).toHaveLength(88);
    expect(whites).toBe(52);
    expect(isBlackKey(61)).toBe(true);
    expect(isBlackKey(64)).toBe(false);
  });

  test('fits whole octaves around a track and stays on the piano', () => {
    // Guitarra, bajo de 5 cuerdas y extremos del piano.
    expect(fitRange(40, 76)).toEqual({ low: 36, high: 83 });
    expect(fitRange(23, 40)).toEqual({ low: 21, high: 47 });
    for (const [low, high] of [
      [60, 60],
      [21, 22],
      [107, 108],
      [0, 127],
    ] as const) {
      const range = fitRange(low, high);
      expect(isBlackKey(range.low) || isBlackKey(range.high)).toBe(false);
      expect(range.low).toBeGreaterThanOrEqual(21);
      expect(range.high).toBeLessThanOrEqual(108);
      expect(range.low).toBeLessThan(range.high);
    }
  });
});

test('names pitches in both notations', () => {
  expect(pitchName(61)).toBe('C#');
  expect(pitchName(67, true)).toBe('Sol');
  expect(pitchNameWithOctave(60)).toBe('C4');
  expect(tuningLabel([64, 59, 55, 50, 45, 40], true)).toBe('Mi La Re Sol Si Mi');
});

test('knows every General MIDI program', () => {
  expect(instrumentName(0)).toBe('Piano de cola');
  expect(instrumentName(30)).toBe('Guitarra distorsionada');
  expect(instrumentName(33)).toBe('Bajo con dedos');
  expect(instrumentName(127)).toBe('Disparo');
  expect(instrumentName(128)).toBe('Instrumento desconocido');
});

test('groups the instruments by family and finds them without accents', () => {
  const all = findInstruments();
  expect(all).toHaveLength(16);
  expect(all.flatMap((family) => family.instruments.map((item) => item.program))).toEqual(
    Array.from({ length: 128 }, (_, i) => i),
  );
  const names = (query: string) =>
    findInstruments(query).flatMap((family) => family.instruments.map((item) => item.name));
  expect(names('violin')).toEqual(['Violín']);
  expect(names('ELECTRICO piano')).toHaveLength(3);
  // El nombre de la familia también sirve.
  expect(names('órganos')).toContain('Acordeón');
  expect(names('zzz')).toEqual([]);
});

test('string sections look like strings, not like voices', () => {
  expect([40, 48, 51, 52].map(instrumentIcon)).toEqual(['strings', 'strings', 'strings', 'voice']);
});
