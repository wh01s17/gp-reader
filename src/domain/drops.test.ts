import { expect, test } from 'vitest';
import { type Chord, chordName, identifyChord } from './chords';
import { DROPS, dropChords, dropShapes } from './drops';
import { type Frets, fretsText } from './voicings';

const GUITAR = [64, 59, 55, 50, 45, 40];
const UKULELE = [69, 64, 60, 67];
const [DROP_2, DROP_3, DROP_24] = DROPS;
const SEVENTHS = ['7', 'm7', 'maj7', '6', 'm6', 'm7♭5', 'dim7', '7sus4', 'm(maj7)', '7♭5', '7♯5'];
const NINTHS = ['9', 'm9', 'maj9', '7♭9', '7♯9'];
const chord = (root: number, type: string): Chord => ({ root, type, bass: null });
const texts = (rows: (Frets | null)[][]) => rows.map((row) => row.map((f) => f && fretsText(f)));
const sound = (tuning: number[], frets: Frets) =>
  frets
    .flatMap((fret, i) => (fret === null ? [] : [(tuning[i] ?? 0) + fret]))
    .sort((a, b) => a - b);

test('each drop lowers its notes by an octave', () => {
  // Cmaj7: Do 60, Mi 64, Sol 67, Si 71. Cada uno parte por el que tiene la fundamental en el bajo.
  const cmaj7 = chord(0, 'maj7');
  expect(dropChords(cmaj7, DROP_2)[0]).toEqual([60, 67, 71, 76]);
  expect(dropChords(cmaj7, DROP_3)[0]).toEqual([60, 71, 76, 79]);
  expect(dropChords(cmaj7, DROP_24)[0]).toEqual([48, 55, 64, 71]);
  for (const drop of DROPS)
    expect(dropChords(cmaj7, drop).map(([bass = 0]) => bass % 12)).toEqual([0, 4, 7, 11]);
});

test('a guitar gets the shapes of every group of strings', () => {
  const cmaj7 = chord(0, 'maj7');
  const two = texts(dropShapes(GUITAR, 0, cmaj7, DROP_2));
  expect(two.map(([root]) => root)).toEqual(['8-10-9-9-x-x', 'x3545x', 'x-x-10-12-12-12']);
  const three = texts(dropShapes(GUITAR, 0, cmaj7, DROP_3));
  expect(three.map(([root]) => root)).toEqual(['8x998x', 'x3x453']);
  const both = texts(dropShapes(GUITAR, 0, cmaj7, DROP_24));
  expect(both.map(([root]) => root)).toEqual(['8-10-x-9-12-x', 'x35x57']);
});

test('every shape sounds like its chord and fits the hand', () => {
  for (const drop of DROPS)
    for (const type of [...SEVENTHS, ...NINTHS])
      for (let root = 0; root < 12; root++) {
        const wanted = chord(root, type);
        const basses = dropChords(wanted, drop).map(([bass = 0]) => bass % 12);
        const rows = dropShapes(GUITAR, 0, wanted, drop);
        expect(rows).toHaveLength(drop === DROP_2 ? 3 : 2);
        for (const row of rows)
          for (const [i, frets] of row.entries()) {
            // Con séptima están todas; a algunas novenas la mano no llega.
            if (!frets) {
              expect(NINTHS).toContain(type);
              continue;
            }
            const used = frets.filter((fret) => fret !== null);
            expect(Math.min(...used)).toBeGreaterThanOrEqual(0);
            expect(Math.max(...used) - Math.min(...used)).toBeLessThanOrEqual(4);
            const midis = sound(GUITAR, frets);
            expect((midis[0] ?? 0) % 12).toBe(basses[i]);
            const names = identifyChord(midis).map((each) => chordName({ ...each, bass: null }));
            expect(names, `${drop.name} ${fretsText(frets)}`).toContain(chordName(wanted));
          }
      }
});

test('chords of three notes have none, and the capo and other tunings are respected', () => {
  expect(dropChords(chord(0, ''), DROP_2)).toEqual([]);
  expect(dropShapes(GUITAR, 0, chord(0, 'm'), DROP_2)).toEqual([]);
  // Con cejilla en el 2, la forma de Cmaj7 suena Dmaj7.
  expect(dropShapes(GUITAR, 2, chord(2, 'maj7'), DROP_2)).toEqual(
    dropShapes(GUITAR, 0, chord(0, 'maj7'), DROP_2),
  );
  // Con cuerdas tan cercanas, en un ukelele solo se alcanzan algunos.
  const reached = SEVENTHS.flatMap((type) =>
    dropShapes(UKULELE, 0, chord(0, type), DROP_2).flatMap((row) =>
      row.map((frets, i) => ({ frets, midis: dropChords(chord(0, type), DROP_2)[i] ?? [] })),
    ),
  ).filter(({ frets }) => frets);
  expect(reached.length).toBeGreaterThan(0);
  const shape = (midis: number[]) => midis.map((midi) => midi - (midis[0] ?? 0));
  for (const { frets, midis } of reached)
    expect(shape(sound(UKULELE, frets ?? []))).toEqual(shape(midis));
  expect(dropShapes(UKULELE, 0, chord(0, '7'), DROP_3)).toEqual([]);
});
