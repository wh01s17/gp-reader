export interface RiffNote {
  /** En pulsos desde el inicio de la vuelta. */
  start: number;
  length: number;
  string: number;
  fret: number;
}

export const RIFF_BEATS = 16;
export const RIFF_TEMPO = 96;

// Pentatónica de Mi menor desde el traste 12: queda a la derecha, lejos del texto.
const NOTES = [
  [0, 0.5, 5, 14],
  [0.5, 0.5, 4, 12],
  [1, 0.5, 4, 14],
  [1.5, 0.5, 3, 12],
  [2, 1, 3, 14],
  [3, 0.5, 2, 12],
  [3.5, 0.5, 2, 15],
  [4, 0.5, 1, 12],
  [4.5, 0.5, 2, 15],
  [5, 0.5, 2, 12],
  [5.5, 0.5, 3, 14],
  [6, 1, 3, 12],
  [6, 1, 2, 12],
  [7, 0.5, 4, 14],
  [7.5, 0.5, 3, 12],
  [8, 0.5, 2, 12],
  [8.5, 0.5, 2, 15],
  [9, 0.5, 1, 12],
  [9.5, 0.5, 1, 15],
  [10, 1.5, 1, 17],
  [11.5, 0.5, 1, 15],
  [12, 1, 1, 19],
  [13, 0.5, 1, 17],
  [13.5, 0.5, 1, 15],
  [14, 0.5, 2, 17],
  [14.5, 0.5, 2, 15],
  [15, 0.5, 3, 14],
  [15.5, 0.5, 4, 14],
] as const;

/** El riff, o una octava más abajo donde el mástil muestra solo los primeros trastes. */
export function riff(low: boolean): RiffNote[] {
  return NOTES.map(([start, length, string, fret]) => ({
    start,
    length,
    string,
    fret: low ? fret - 12 : fret,
  }));
}

export interface Occurrence extends RiffNote {
  /** Pulso absoluto en que suena esta vuelta de la nota. */
  at: number;
}

/** Notas que empiezan en (`from`, `to`], contando todas las vueltas. */
export function notesBetween(notes: RiffNote[], from: number, to: number): Occurrence[] {
  const found: Occurrence[] = [];
  for (let loop = Math.floor(from / RIFF_BEATS); loop * RIFF_BEATS <= to; loop++) {
    for (const note of notes) {
      const at = loop * RIFF_BEATS + note.start;
      if (at > from && at <= to) found.push({ ...note, at });
    }
  }
  return found;
}
