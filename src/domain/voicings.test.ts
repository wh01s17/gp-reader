import { expect, test } from 'vitest';
import { CHORD_TYPES, type Chord, chordName, identifyChord } from './chords';
import { closedChords, fretsText, voicings } from './voicings';

const GUITAR = [64, 59, 55, 50, 45, 40];
const UKULELE = [69, 64, 60, 67];
const BASS = [43, 38, 33, 28];
const chord = (root: number, type = '', bass: number | null = null): Chord => ({
  root,
  type,
  bass,
});
const texts = (tuning: number[], wanted: Chord, capo = 0) =>
  voicings(tuning, capo, wanted).map(fretsText);
const sound = (tuning: number[], frets: (number | null)[], capo = 0) =>
  frets.flatMap((fret, i) => (fret === null ? [] : [(tuning[i] ?? 0) + capo + fret]));

test('the shapes everybody learns come first', () => {
  const first = {
    C: [chord(0), 'x32010'],
    D: [chord(2), 'xx0232'],
    E: [chord(4), '022100'],
    F: [chord(5), '133211'],
    G: [chord(7), '320003'],
    A: [chord(9), 'x02220'],
    Am: [chord(9, 'm'), 'x02210'],
    Em: [chord(4, 'm'), '022000'],
    Dm: [chord(2, 'm'), 'xx0231'],
    Bm: [chord(11, 'm'), 'x24432'],
    G7: [chord(7, '7'), '320001'],
    B7: [chord(11, '7'), 'x21202'],
    Cmaj7: [chord(0, 'maj7'), 'x32000'],
    Am7: [chord(9, 'm7'), 'x02010'],
  } as const;
  expect(texts(UKULELE, chord(0))).toContain('0003');
  expect(texts(UKULELE, chord(7))).toContain('0232');
  const seen = Object.fromEntries(
    Object.entries(first).map(([name, [wanted]]) => [name, texts(GUITAR, wanted).slice(0, 3)]),
  );
  for (const [name, [, frets]] of Object.entries(first)) expect(seen[name], name).toContain(frets);
});

test('every shape sounds like its chord, with every instrument', () => {
  for (const tuning of [GUITAR, UKULELE, [...GUITAR, 35]])
    for (const type of CHORD_TYPES)
      for (const root of [0, 3, 10]) {
        const shapes = voicings(tuning, 0, chord(root, type));
        if (tuning.length > 4) expect(shapes.length, `${root}${type}`).toBeGreaterThan(0);
        for (const frets of shapes) {
          const midis = sound(tuning, frets);
          if (tuning !== UKULELE) expect(Math.min(...midis) % 12).toBe(root);
          const names = identifyChord(midis).map((each) => chordName({ ...each, bass: null }));
          expect(names, fretsText(frets)).toContain(chordName(chord(root, type)));
        }
      }
});

test('a capo and another bass are respected', () => {
  // Con cejilla en el 2, la forma de Do suena Re.
  expect(texts(GUITAR, chord(2), 2).slice(0, 3)).toContain('x32010');
  for (const frets of voicings(GUITAR, 0, chord(0, '', 7)))
    expect(Math.min(...sound(GUITAR, frets)) % 12).toBe(7);
  expect(texts(BASS, chord(4, '5')).length).toBeGreaterThan(0);
});

test('closed chords have one turn per note', () => {
  expect(closedChords(chord(0))).toEqual([
    [60, 64, 67],
    [64, 67, 72],
    [67, 72, 76],
  ]);
  expect(closedChords(chord(9, 'm', 7))[0]).toEqual([55, 57, 60, 64]);
});

test('frets are written from the lowest string', () => {
  expect(fretsText([0, 1, 0, 2, 3, null])).toBe('x32010');
  expect(fretsText([10, 12, 12, 12, 10, null])).toBe('x-10-12-12-12-10');
});

test('names follow the key and the language', () => {
  expect(chordName(chord(10, 'm7', 5), false, true)).toBe('Bbm7/F');
  expect(chordName(chord(10, 'm7'))).toBe('A#m7');
  expect(chordName(chord(3, ''), true, true)).toBe('Mib');
});
