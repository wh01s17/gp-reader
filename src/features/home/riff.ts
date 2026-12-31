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
// Sube desde la sexta cuerda y vuelve a ella, para que lleguen notas a las seis por igual.
const NOTES = [
  [0, 1, 6, 12],
  [1, 0.5, 6, 15],
  [1.5, 0.5, 5, 12],
  [2, 0.5, 5, 14],
  [2.5, 0.5, 4, 12],
  [3, 0.5, 4, 14],
  [3.5, 0.5, 3, 12],
  [4, 1, 3, 14],
  [5, 0.5, 2, 12],
  [5.5, 0.5, 2, 15],
  [6, 1, 6, 12],
  [6, 1, 1, 12],
  [7, 0.5, 2, 15],
  [7.5, 0.5, 2, 12],
  [8, 0.5, 1, 12],
  [8.5, 0.5, 1, 15],
  [9, 1.5, 1, 17],
  [10.5, 0.5, 1, 15],
  [11, 0.5, 2, 15],
  [11.5, 0.5, 2, 12],
  [12, 0.5, 3, 14],
  [12.5, 0.5, 3, 12],
  [13, 0.5, 4, 14],
  [13.5, 0.5, 4, 12],
  [14, 0.5, 5, 14],
  [14.5, 0.5, 5, 12],
  [15, 0.5, 6, 15],
  [15.5, 0.5, 6, 14],
] as const;

// La misma escala repartida por un mástil corto, donde el camino ocupa todo el ancho. Alterna los dos
// lados y no usa cuerdas al aire: con las notas juntas en un borde, el plano parece ladeado.
const SPREAD = [
  [0, 1, 6, 3],
  [1, 0.5, 6, 7],
  [1.5, 0.5, 5, 5],
  [2, 0.5, 5, 2],
  [2.5, 0.5, 4, 5],
  [3, 0.5, 4, 9],
  [3.5, 0.5, 3, 7],
  [4, 1, 3, 4],
  [5, 0.5, 2, 5],
  [5.5, 0.5, 2, 8],
  [6, 1, 6, 5],
  [6, 1, 1, 7],
  [7, 0.5, 2, 3],
  [7.5, 0.5, 2, 5],
  [8, 0.5, 1, 5],
  [8.5, 0.5, 1, 3],
  [9, 1.5, 1, 7],
  [10.5, 0.5, 1, 5],
  [11, 0.5, 2, 8],
  [11.5, 0.5, 2, 5],
  [12, 0.5, 3, 2],
  [12.5, 0.5, 3, 7],
  [13, 0.5, 4, 9],
  [13.5, 0.5, 4, 5],
  [14, 0.5, 5, 2],
  [14.5, 0.5, 5, 7],
  [15, 0.5, 6, 5],
  [15.5, 0.5, 6, 7],
] as const;

/** Lo que cabe en un teléfono y alcanza para el riff repartido. */
export const SHORT_NECK = 9;

/**
 * `high`, lejos del texto en un mástil completo; `low`, lo mismo con el mástil al revés; `spread`, por
 * todo un mástil corto.
 */
export function riff(place: 'high' | 'low' | 'spread'): RiffNote[] {
  const notes = place === 'spread' ? SPREAD : NOTES;
  return notes.map(([start, length, string, fret]) => ({
    start,
    length,
    string,
    fret: place === 'low' ? fret - 12 : fret,
  }));
}

/** La parte de una nota larga que se ve como estela: deja un hueco antes de la siguiente. */
const TRAIL = 0.85;
/** Lo que dura la estela, en pulsos. Las notas cortas no llevan. */
export const trailOf = ({ length }: RiffNote): number => (length >= 1 ? length * TRAIL : 0);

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
