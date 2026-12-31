import { pitchName } from './pitch';

/** Semitonos sobre la fundamental → cómo se escribe. De lo más común a lo más raro. */
const TYPES: readonly (readonly [string, readonly number[]])[] = [
  ['', [0, 4, 7]],
  ['m', [0, 3, 7]],
  ['5', [0, 7]],
  ['7', [0, 4, 7, 10]],
  ['m7', [0, 3, 7, 10]],
  ['maj7', [0, 4, 7, 11]],
  ['sus4', [0, 5, 7]],
  ['sus2', [0, 2, 7]],
  ['dim', [0, 3, 6]],
  ['aug', [0, 4, 8]],
  ['6', [0, 4, 7, 9]],
  ['m6', [0, 3, 7, 9]],
  ['m7♭5', [0, 3, 6, 10]],
  ['dim7', [0, 3, 6, 9]],
  ['add9', [0, 2, 4, 7]],
  ['m(add9)', [0, 2, 3, 7]],
  ['7sus4', [0, 5, 7, 10]],
  ['9', [0, 2, 4, 7, 10]],
  ['m9', [0, 2, 3, 7, 10]],
  ['maj9', [0, 2, 4, 7, 11]],
  ['6/9', [0, 2, 4, 7, 9]],
  ['m(maj7)', [0, 3, 7, 11]],
  ['7♭9', [0, 1, 4, 7, 10]],
  ['7♯9', [0, 3, 4, 7, 10]],
  ['7♭5', [0, 4, 6, 10]],
  ['7♯5', [0, 4, 8, 10]],
];

export const CHORD_TYPES = TYPES.map(([type]) => type);
export const CHORD_STEPS: Readonly<Record<string, readonly number[]>> = Object.fromEntries(TYPES);

const same = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && a.every((step, i) => step === b[i]);
/** Con tercera y séptima, la quinta se suele dejar fuera y el acorde se reconoce igual. */
export const withoutFifth = (steps: readonly number[]) =>
  steps.includes(7) &&
  steps.some((s) => s === 3 || s === 4) &&
  steps.some((s) => s === 10 || s === 11)
    ? steps.filter((s) => s !== 7)
    : null;

export interface Chord {
  /** Fundamental, de 0 (Do) a 11 (Si). */
  root: number;
  type: string;
  /** La nota más grave, si no es la fundamental. */
  bass: number | null;
}

/**
 * Los nombres posibles de unas notas que suenan juntas, el más probable primero. Vacío si son menos de
 * dos notas distintas o no forman un acorde conocido.
 */
export function identifyChord(midis: number[]): Chord[] {
  if (!midis.length) return [];
  const pitches = [...new Set(midis.map((midi) => midi % 12))];
  const bass = Math.min(...midis) % 12;
  const found: (Chord & { doubt: number })[] = [];
  for (const root of pitches) {
    const steps = pitches.map((pitch) => (pitch - root + 12) % 12).sort((a, b) => a - b);
    for (const [order, [type, full]] of TYPES.entries()) {
      const complete = same(steps, full);
      const reduced = complete ? null : withoutFifth(full);
      if (!complete && !(reduced && same(steps, reduced))) continue;
      const inverted = root !== bass;
      // Lo que sostiene un nombre: estar completo y tener la fundamental en el bajo.
      const doubt = (complete ? 0 : 100) + (inverted ? 200 : 0) + order;
      found.push({ root, type, bass: inverted ? bass : null, doubt });
    }
  }
  return found.sort((a, b) => a.doubt - b.doubt).map(({ doubt: _, ...chord }) => chord);
}

/** Listo para escribir: con trastes si el instrumento tiene cuerdas, o con alturas. */
export interface WrittenChord {
  name: string;
  /** Desde la cuerda más aguda y contados desde la cejilla. `null` no suena. */
  frets?: readonly (number | null)[];
  /** Las que suenan, en MIDI. */
  midis?: readonly number[];
  /** Con su dibujo al inicio de la hoja. */
  diagram: boolean;
}

export interface ChordShape {
  /** Por cuerda, desde la más aguda: 0 al aire, `null` si no suena. Se cuentan desde la cejilla fija. */
  frets: (number | null)[];
  /** Primer traste que se dibuja. Con 1 se ve la cejuela. */
  first: number;
  rows: number;
  /** Un dedo que pisa varias cuerdas, de una a otra. */
  barre: { fret: number; from: number; to: number } | null;
}

const MIN_ROWS = 4;
const FINGERS = 4;

/** La digitación escrita en la tablatura, lista para dibujar. */
export function chordShape(
  notes: { string: number | null; fret: number | null; isDead: boolean }[],
  strings: number,
  capo: number,
): ChordShape {
  const frets: (number | null)[] = Array(strings).fill(null);
  for (const { string, fret, isDead } of notes)
    if (string !== null && fret !== null && !isDead) frets[string - 1] = Math.max(0, fret - capo);
  const pressed = frets.filter((fret) => fret !== null && fret > 0) as number[];
  const low = Math.min(...pressed);
  const high = Math.max(...pressed);
  const first = !pressed.length || high <= MIN_ROWS ? 1 : low;
  const rows = pressed.length ? Math.max(MIN_ROWS, high - first + 1) : MIN_ROWS;

  // Hace falta cuando hay más notas pisadas que dedos.
  const from = frets.indexOf(low);
  const to = frets.lastIndexOf(low);
  const crossesOpen = frets.slice(from, to + 1).includes(0);
  const barre =
    pressed.length > FINGERS && to > from && !crossesOpen ? { fret: low, from, to } : null;
  return { frets, first, rows, barre };
}

const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const STEPS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const LATIN_FLATS = ['Do', 'Reb', 'Re', 'Mib', 'Mi', 'Fa', 'Solb', 'Sol', 'Lab', 'La', 'Sib', 'Si'];

/** Con bemoles donde la tonalidad los usa. */
export const rootName = (pitch: number, latin = false, flats = false): string =>
  (flats && (latin ? LATIN_FLATS : FLATS)[pitch % 12]) || pitchName(pitch, latin);

export const chordName = ({ root, type, bass }: Chord, latin = false, flats = false): string =>
  rootName(root, latin, flats) + type + (bass === null ? '' : `/${rootName(bass, latin, flats)}`);

/** «Am7/G» un tono más arriba es «Bm7/A». Lo que no empieza con una nota queda como estaba. */
export const transposeChordName = (name: string, semitones: number, flats: boolean): string =>
  name.replace(/(^|\/)([A-G])([#♯b♭]?)/g, (_, start: string, letter: string, sign: string) => {
    const alter = sign === '#' || sign === '♯' ? 1 : sign ? -1 : 0;
    const pitch = ((((STEPS[letter] ?? 0) + alter + semitones) % 12) + 12) % 12;
    return start + (flats ? FLATS[pitch] : pitchName(pitch));
  });
