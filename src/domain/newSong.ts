import type { NoteValue } from './editing';
import { ENSEMBLES, type EnsembleId, STANDARD_GUITAR } from './ensembles';
import type { Meter } from './metronome';

export type Swing = 'none' | 'eighth' | 'sixteenth';
export type Figure = 'quarter' | 'eighth' | 'triplet' | 'sixteenth';

export interface SongKey {
  /** Clase de altura: 0 es Do. */
  root: number;
  minor: boolean;
}

/** Lo que se elige antes de empezar a escribir. */
export interface NewSong {
  title: string;
  artist: string;
  style: StyleId;
  meter: Meter;
  /** Negras por minuto. */
  tempo: number;
  swing: Swing;
  /** Con la que se parte escribiendo. */
  figure: Figure;
  key: SongKey;
  bars: number;
  /** Con qué instrumentos. Los cuatro que siguen valen con `band`. */
  ensemble: EnsembleId;
  /** Afinación de cada una; `null` si no está. */
  guitar: number[] | null;
  bass: number[] | null;
  piano: boolean;
  drums: boolean;
}

/** Lo que propone un estilo. Todo se puede cambiar después. */
type Suggestion = Pick<NewSong, 'meter' | 'tempo' | 'swing' | 'figure' | 'key' | 'bars'>;
interface Style extends Suggestion {
  name: string;
  /** Instrumento General MIDI de la guitarra. */
  guitarSound: number;
  bassSound: number;
}

const NYLON = 24;
const STEEL = 25;
const JAZZ = 26;
const CLEAN = 27;
const OVERDRIVE = 29;
const DISTORTION = 30;
const DOUBLE_BASS = 32;
const FINGER_BASS = 33;
const PICK_BASS = 34;

const FOUR = { numerator: 4, denominator: 4 };
const major = (root: number): SongKey => ({ root, minor: false });
const minor = (root: number): SongKey => ({ root, minor: true });

const style = (
  name: string,
  tempo: number,
  key: SongKey,
  guitarSound: number,
  rest: Partial<Style> = {},
): Style => ({
  name,
  tempo,
  key,
  guitarSound,
  bassSound: FINGER_BASS,
  meter: FOUR,
  swing: 'none',
  figure: 'eighth',
  bars: 16,
  ...rest,
});

export const STYLES = {
  none: style('Sin estilo', 120, major(0), STEEL, { figure: 'quarter' }),
  rock: style('Rock', 120, minor(4), OVERDRIVE, { bassSound: PICK_BASS }),
  metal: style('Metal', 160, minor(4), DISTORTION, { bassSound: PICK_BASS, figure: 'sixteenth' }),
  punk: style('Punk', 180, major(9), DISTORTION, { bassSound: PICK_BASS }),
  pop: style('Pop', 110, major(7), CLEAN),
  blues: style('Blues', 90, major(9), OVERDRIVE, { swing: 'eighth', bars: 12 }),
  jazz: style('Jazz', 140, major(0), JAZZ, {
    swing: 'eighth',
    bassSound: DOUBLE_BASS,
    bars: 32,
  }),
  funk: style('Funk', 100, minor(4), CLEAN, { figure: 'sixteenth' }),
  reggae: style('Reggae', 76, minor(9), CLEAN),
  bossa: style('Bossa nova', 130, minor(9), NYLON, { bassSound: DOUBLE_BASS }),
  ballad: style('Balada', 70, major(0), STEEL),
  folk: style('Folclore', 100, minor(9), NYLON, { meter: { numerator: 6, denominator: 8 } }),
  waltz: style('Vals', 150, major(0), STEEL, {
    meter: { numerator: 3, denominator: 4 },
    figure: 'quarter',
  }),
  classical: style('Clásica', 90, major(0), NYLON),
} as const satisfies Record<string, Style>;

export type StyleId = keyof typeof STYLES;
export const STYLE_IDS = Object.keys(STYLES) as StyleId[];

export const METERS: Meter[] = [
  [4, 4],
  [3, 4],
  [2, 4],
  [5, 4],
  [6, 8],
  [7, 8],
  [9, 8],
  [12, 8],
].map(([numerator = 4, denominator = 4]) => ({ numerator, denominator }));

export const MIN_TEMPO = 30;
export const MAX_TEMPO = 300;
export const MAX_BARS = 200;

const suggestionOf = (id: StyleId): Suggestion => {
  const { meter, tempo, swing, figure, key, bars } = STYLES[id];
  return { meter: { ...meter }, tempo, swing, figure, key: { ...key }, bars };
};

export const newSong = (): NewSong => ({
  title: '',
  artist: '',
  style: 'none',
  ...suggestionOf('none'),
  ensemble: 'band',
  guitar: STANDARD_GUITAR,
  bass: null,
  piano: false,
  drums: false,
});

/** «Sin título», o con número si ya hay otra: en Recientes se tienen que distinguir. */
export function untitled(taken: readonly string[]): string {
  const name = 'Sin título';
  let number = 1;
  while (taken.includes(number > 1 ? `${name} ${number}` : name)) number++;
  return number > 1 ? `${name} ${number}` : name;
}

export type Suggested = keyof Suggestion;

/** Cambia el estilo y lo que propone, menos lo que ya se eligió a mano. */
export function withStyle(song: NewSong, id: StyleId, chosen: ReadonlySet<Suggested>): NewSong {
  const offered = Object.entries(suggestionOf(id)).filter(([k]) => !chosen.has(k as Suggested));
  return { ...song, style: id, ...Object.fromEntries(offered) };
}

/** En 6/8 y parecidos las corcheas ya van de a tres: el swing no se aplica. */
export const canSwing = ({ denominator }: Meter): boolean => denominator === 4;

export const FIGURE_VALUES: Record<Figure, NoteValue> = {
  quarter: { duration: 4, dots: 0, triplet: false },
  eighth: { duration: 8, dots: 0, triplet: false },
  triplet: { duration: 8, dots: 0, triplet: true },
  sixteenth: { duration: 16, dots: 0, triplet: false },
};

/** Alteraciones de la armadura desde Do: positivas, sostenidos; negativas, bemoles. */
const MAJOR_FIFTHS = [0, -5, 2, -3, 4, -1, 6, 1, -4, 3, -2, 5];
const SHARPS = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const FLATS = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b'];
const LATIN: Record<string, string> = {
  c: 'Do',
  d: 'Re',
  e: 'Mi',
  f: 'Fa',
  g: 'Sol',
  a: 'La',
  b: 'Si',
};

export const fifthsOf = ({ root, minor: isMinor }: SongKey): number =>
  // La menor tiene la armadura de la mayor que está una tercera menor arriba.
  MAJOR_FIFTHS[(root + (isMinor ? 3 : 0)) % 12] ?? 0;

const spelling = (key: SongKey) => (fifthsOf(key) < 0 ? FLATS : SHARPS)[key.root] ?? 'c';

export function keyName(key: SongKey, latin: boolean): string {
  const [letter = 'c', accidental = ''] = spelling(key);
  return (
    (latin ? LATIN[letter] : letter.toUpperCase()) + accidental.replace('#', '♯').replace('b', '♭')
  );
}

export function keySignatureText(key: SongKey): string {
  const count = fifthsOf(key);
  if (!count) return 'Sin alteraciones';
  const one = count > 0 ? 'sostenido' : 'bemol';
  return `${Math.abs(count)} ${one}${Math.abs(count) > 1 ? (one === 'bemol' ? 'es' : 's') : ''}`;
}

const TEX_SWING: Record<Swing, string> = {
  none: 'none',
  eighth: 'triplet8th',
  sixteenth: 'triplet16th',
};
const quote = (text: string) =>
  `"${text
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[\\"]/g, (c) => `\\${c}`)}"`;
const pitch = (midi: number) => `${SHARPS[midi % 12]}${Math.floor(midi / 12) - 1}`;

/** Compases vacíos listos para escribir. `mark` distingue dos canciones creadas con lo mismo. */
export function toAlphaTex(song: NewSong, mark: string): string {
  const { guitarSound, bassSound } = STYLES[song.style];
  const { numerator, denominator } = song.meter;
  const key = `\\ks ${spelling(song.key)}${song.key.minor ? 'minor' : 'major'}`;
  const swing = canSwing(song.meter) ? TEX_SWING[song.swing] : 'none';
  const meter = `\\ts ${numerator} ${denominator} \\tf ${swing}`;
  const empty = Array(song.bars).fill('()').join(' |\n');
  const strings = (name: string, sound: number, tuning: number[], clef: string) =>
    `\\track ${quote(name)} \\staff {score tabs} \\tuning ${tuning.map(pitch).join(' ')} \\instrument ${sound}\n${meter} ${key} \\clef ${clef}\n${empty}`;
  const parts = ENSEMBLES[song.ensemble].parts.map(({ name, program, clefs, sounding }) => {
    const staves = clefs.map(
      (clef, i) =>
        `\\staff {score} \\tuning none${i ? '' : ` \\instrument ${program}`}${sounding ? ` \\displaytranspose ${-sounding}` : ''}\n${i ? '' : `${meter} `}${key} \\clef ${clef}\n${empty}`,
    );
    return `\\track ${quote(name)} ${staves.join('\n')}`;
  });
  const band = !parts.length;
  if (band && song.guitar) parts.push(strings('Guitarra', guitarSound, song.guitar, 'g2'));
  if (band && song.bass) parts.push(strings('Bajo', bassSound, song.bass, 'f4'));
  if ((band && song.piano) || !(parts.length || song.drums))
    parts.push(
      `\\track "Piano" \\staff {score} \\instrument 0\n${meter} ${key} \\clef g2\n${empty}\n\\staff {score}\n${key} \\clef f4\n${empty}`,
    );
  if (band && song.drums)
    parts.push(`\\track "Batería" \\instrument percussion\n${meter} \\clef neutral\n${empty}`);
  const artist = song.artist.trim() ? `\\artist ${quote(song.artist)}\n` : '';
  return `// ${mark}\n\\title ${quote(song.title || 'Sin título')}\n${artist}\\tempo ${song.tempo}\n.\n${parts.join('\n')}`;
}
