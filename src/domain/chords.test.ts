import { expect, test } from 'vitest';
import { chordShape, identifyChord } from './chords';

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const names = (...midis: number[]) =>
  identifyChord(midis).map(
    ({ root, type, bass }) => `${NAMES[root]}${type}${bass === null ? '' : `/${NAMES[bass]}`}`,
  );
/** Trastes de la sexta a la primera, como se escriben: x32010. */
const guitar = (frets: string) =>
  [40, 45, 50, 55, 59, 64].flatMap((open, i) =>
    frets[i] === 'x' ? [] : [open + Number(frets[i])],
  );

test('names the usual open chords', () => {
  const chords = {
    x32010: 'C',
    '022100': 'E',
    '022000': 'Em',
    x02210: 'Am',
    xx0232: 'D',
    '320003': 'G',
    '133211': 'F',
    x24432: 'Bm',
    x21202: 'B7',
    x32000: 'Cmaj7',
    xx0233: 'Dsus4',
    '022xxx': 'E5',
    xx0101: 'Ddim7',
  };
  for (const [frets, name] of Object.entries(chords)) expect(names(...guitar(frets))[0]).toBe(name);
});

test('an inversion keeps its name and says the bass', () => {
  expect(names(60, 64, 67)[0]).toBe('C');
  expect(names(64, 67, 72)[0]).toBe('C/E');
  expect(names(67, 72, 76)[0]).toBe('C/G');
});

test('ambiguous notes give every name, the one of the bass first', () => {
  expect(names(60, 64, 67, 69)).toEqual(['C6', 'Am7/C']);
  expect(names(57, 60, 64, 67)).toEqual(['Am7', 'C6/A']);
  expect(names(60, 62, 67)).toEqual(['Csus2', 'Gsus4/C']);
  expect(names(60, 64, 68)).toHaveLength(3);
});

test('a missing fifth is still the chord, and loose notes are none', () => {
  expect(names(48, 64, 70)[0]).toBe('C7');
  expect(names(60)).toEqual([]);
  expect(names(60, 72)).toEqual([]);
  expect(names(60, 64)).toEqual([]);
  expect(names(60, 61, 62)).toEqual([]);
  expect(names()).toEqual([]);
});

const shape = (frets: string, capo = 0) =>
  chordShape(
    [...frets]
      .reverse()
      .flatMap((fret, i) =>
        fret === 'x' ? [] : [{ string: i + 1, fret: Number(fret) + capo, isDead: false }],
      ),
    frets.length,
    capo,
  );

test('draws open chords from the nut and high ones from their fret', () => {
  expect(shape('x32010')).toEqual({
    frets: [0, 1, 0, 2, 3, null],
    first: 1,
    rows: 4,
    barre: null,
  });
  expect(shape('x79997')).toMatchObject({ first: 7, barre: { fret: 7, from: 0, to: 4 } });
  // Con cejilla fija la digitación es la misma.
  expect(shape('x32010', 3)).toEqual(shape('x32010'));
});

test('a barre only when the fingers run out', () => {
  expect(shape('133211').barre).toEqual({ fret: 1, from: 0, to: 5 });
  expect(shape('x02220').barre).toBeNull();
  expect(shape('xxxxxx')).toMatchObject({ first: 1, rows: 4, barre: null });
});
