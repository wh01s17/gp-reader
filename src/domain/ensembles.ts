import { instrumentName } from './instruments';
import { scoreRank } from './orchestra';

/** Clave de cada pentagrama, como se escribe en alphaTex. */
export type Clef = 'g2' | 'f4' | 'c3' | 'n';

/** Un instrumento que se agrega a una canción. */
export interface Part {
  name: string;
  /** Instrumento General MIDI. */
  program: number;
  /** Una por pentagrama: el piano tiene dos. */
  clefs: Clef[];
  /** Semitonos entre lo escrito y lo que suena: un contrabajo suena una octava más grave. */
  sounding: number;
  /** Afinación, de la cuerda más aguda a la más grave. `null` sin tablatura. */
  tuning: number[] | null;
  drums?: true;
}

export const DRUM_KIT: Part = {
  name: 'Batería',
  program: 0,
  clefs: ['n'],
  sounding: 0,
  tuning: null,
  drums: true,
};

export const STANDARD_GUITAR = [64, 59, 55, 50, 45, 40];
export const STANDARD_BASS = [43, 38, 33, 28];

const inside = (...ranges: [number, number][]) => {
  const all = new Set(
    ranges.flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, i) => from + i)),
  );
  return (program: number) => all.has(program);
};
const isGuitar = inside([24, 31]);
const isBass = inside([32, 39]);
/** Pianos, celesta, marimba, órganos, acordeón y arpa. */
const hasTwoStaves = inside([0, 8], [12, 12], [16, 21], [23, 23], [46, 46]);
/** Violonchelo, contrabajo, timbales, trombón, tuba y fagot. */
const isLow = inside([42, 43], [47, 47], [57, 58], [70, 70]);
const VIOLA = 41;
const soundsLower = inside([24, 39], [43, 43]);
/** Celesta, glockenspiel, xilófono y flautín. */
const soundsHigher = inside([8, 9], [13, 13], [72, 72]);

function clefsOf(program: number): Clef[] {
  if (hasTwoStaves(program)) return ['g2', 'f4'];
  if (isBass(program) || isLow(program)) return ['f4'];
  return [program === VIOLA ? 'c3' : 'g2'];
}

/** Cómo se escribe normalmente ese instrumento. */
export function partOf(program: number, name = instrumentName(program)): Part {
  return {
    name,
    program,
    clefs: clefsOf(program),
    sounding: soundsLower(program) ? -12 : soundsHigher(program) ? 12 : 0,
    tuning: isGuitar(program) ? STANDARD_GUITAR : isBass(program) ? STANDARD_BASS : null,
  };
}

/** El segundo violín es «Violín 2». */
export function distinctName(name: string, taken: readonly string[]): string {
  let number = 1;
  while (taken.includes(number > 1 ? `${name} ${number}` : name)) number++;
  return number > 1 ? `${name} ${number}` : name;
}

/**
 * Dónde va uno nuevo entre los que hay: después del último de los que se escriben más arriba que él o a su
 * altura. `null` es una batería, que no cuenta.
 */
export function placeFor(program: number, programs: readonly (number | null)[]): number {
  const rank = scoreRank(program);
  return programs.findLastIndex((other) => other !== null && scoreRank(other) <= rank) + 1;
}

const violins = [partOf(40, 'Violín I'), partOf(40, 'Violín II')];
const lowStrings = [partOf(41), partOf(42)];
const bass = partOf(43, 'Contrabajo');
const singer = (name: string, clef: Clef, sounding = 0): Part => ({
  ...partOf(52, name),
  clefs: [clef],
  sounding,
});

/** Con qué parte una canción nueva. `band` se arma eligiendo guitarra, bajo y piano. */
export const ENSEMBLES = {
  band: { name: 'Banda', parts: [] },
  quartet: { name: 'Cuarteto de cuerdas', parts: [...violins, ...lowStrings] },
  strings: { name: 'Orquesta de cuerdas', parts: [...violins, ...lowStrings, bass] },
  winds: {
    name: 'Quinteto de vientos',
    parts: [partOf(73), partOf(68), partOf(71), partOf(60), partOf(70)],
  },
  brass: {
    name: 'Quinteto de metales',
    parts: [
      partOf(56, 'Trompeta I'),
      partOf(56, 'Trompeta II'),
      partOf(60),
      partOf(57),
      partOf(58),
    ],
  },
  choir: {
    name: 'Coro',
    parts: [
      singer('Soprano', 'g2'),
      singer('Contralto', 'g2'),
      singer('Tenor', 'g2', -12),
      singer('Bajo', 'f4'),
    ],
  },
  orchestra: {
    name: 'Orquesta',
    parts: [73, 68, 71, 70, 60, 56, 57, 58, 47]
      .map((program) => partOf(program))
      .concat(violins, lowStrings, bass),
  },
} as const satisfies Record<string, { name: string; parts: readonly Part[] }>;

export type EnsembleId = keyof typeof ENSEMBLES;
export const ENSEMBLE_IDS = Object.keys(ENSEMBLES) as EnsembleId[];
