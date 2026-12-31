import type { Meter } from './metronome';

/** Cómo se reparten dos notas iguales al tocar. Los números son los de alphaTab. */
export const FEELS = [
  [0, 'Sin swing'],
  [2, 'Swing en las corcheas'],
  [1, 'Swing en las semicorcheas'],
  [4, 'Corcheas: una larga y una corta'],
  [3, 'Semicorcheas: una larga y una corta'],
  [6, 'Corcheas: una corta y una larga'],
  [5, 'Semicorcheas: una corta y una larga'],
] as const;
export type Feel = (typeof FEELS)[number][0];

/** Lo que vale en un compás para todos los instrumentos. */
export interface BarMarks {
  meter: Meter;
  key: Key;
  feel: Feel;
  /** Negras por minuto al empezar el compás. */
  tempo: number;
  /** El tempo cambia justo aquí. En el primer compás siempre. */
  tempoHere: boolean;
  repeatStart: boolean;
  /** Cuántas veces suena en total lo que termina aquí. 0: no termina una repetición. */
  repeats: number;
  /** A qué compás se vuelve desde este. */
  repeatFrom: number;
  /** Hay una repetición empezada que todavía no termina en ningún compás. */
  unclosed: boolean;
  /** La sección que empieza aquí. Vacía si no empieza ninguna. */
  section: string;
  /** En qué vueltas se toca, contadas desde 1. Vacío: en todas. */
  endings: number[];
}

/** Sostenidos de la armadura, o bemoles si es negativo. */
export interface Key {
  fifths: number;
  minor: boolean;
}

export const SECTION_NAMES = ['Intro', 'Verso', 'Precoro', 'Coro', 'Puente', 'Solo', 'Final'];
export const MAX_ENDINGS = 8;
export const MAX_REPEATS = 99;
export const MAX_NUMERATOR = 32;
export const DENOMINATORS = [1, 2, 4, 8, 16, 32] as const;

const CIRCLE = 'FCGDAEB';
const LATIN: Record<string, string> = {
  C: 'Do',
  D: 'Re',
  E: 'Mi',
  F: 'Fa',
  G: 'Sol',
  A: 'La',
  B: 'Si',
};

/** Con su escritura exacta: seis bemoles es Sol♭ y no Fa♯. */
export function keyLabel({ fifths, minor }: Key, latin: boolean): string {
  // Do está un lugar después de Fa, y la relativa menor tres más allá.
  const place = fifths + (minor ? 4 : 1);
  const letter = CIRCLE[((place % 7) + 7) % 7] ?? 'C';
  const sign = place < 0 ? '♭' : place > 6 ? '♯' : '';
  return `${latin ? LATIN[letter] : letter}${sign} ${minor ? 'menor' : 'mayor'}`;
}

export function accidentalsText(fifths: number): string {
  const count = Math.abs(fifths);
  if (!count) return 'sin alteraciones';
  if (fifths > 0) return `${count} sostenido${count > 1 ? 's' : ''}`;
  return `${count} bemol${count > 1 ? 'es' : ''}`;
}

/** De siete bemoles a siete sostenidos. */
export const ALL_FIFTHS = Array.from({ length: 15 }, (_, i) => i - 7);

/** La armadura que lee un instrumento que suena a `semitones` de lo que está escrito. */
export function writtenFifths(fifths: number, semitones: number): number {
  if (semitones % 12 === 0) return fifths;
  return ((((fifths - 7 * semitones + 5) % 12) + 12) % 12) - 5;
}
