import { SCALE_IDS, SCALES, type ScaleChoice } from './scales';

/** Lo que se toca en un pasaje, para buscarle la escala. */
export interface HeardNotes {
  /** Cuánto dura en total cada nota, de Do a Si. */
  time: number[];
  /** La más grave del final, de 0 a 11: ahí suele descansar la música. */
  last: number | null;
}

export interface ScaleMatch extends ScaleChoice {
  /** Qué parte de lo que suena está en la escala, de 0 a 1. */
  share: number;
}

/** Lo que se le puede quedar fuera: notas de paso. */
const LEAST = 0.8;
/** Las que se piensan primero, si calzan igual. */
const USUAL: Partial<Record<ScaleChoice['id'], number>> = {
  major: 0.5,
  minor: 0.5,
  'pentatonic-minor': 0.4,
  'pentatonic-major': 0.3,
  blues: 0.2,
  'harmonic-minor': 0.15,
  dorian: 0.1,
  mixolydian: 0.1,
};

/** Las escalas en que cabe lo que suena, la más probable primero. */
export function findScales({ time, last }: HeardNotes, count = 5): ScaleMatch[] {
  const total = time.reduce((sum, each) => sum + each, 0);
  if (time.filter(Boolean).length < 3) return [];
  const found: (ScaleMatch & { score: number })[] = [];
  for (let root = 0; root < 12; root++) {
    const of = (step: number) => (time[(root + step) % 12] ?? 0) / total;
    // Una escala sin su tónica no es la que se está tocando.
    if (!of(0)) continue;
    for (const id of SCALE_IDS) {
      const steps: readonly number[] = SCALES[id].steps;
      if (steps.length < 5) continue;
      const share = steps.reduce((sum, step) => sum + of(step), 0);
      if (share < LEAST) continue;
      const unused = steps.filter((step) => !of(step)).length;
      const score =
        share * 12 -
        unused * 0.8 +
        of(0) * 3 +
        of(7) +
        (last === root ? 0.8 : 0) +
        (USUAL[id] ?? 0);
      found.push({ root, id, share: Math.min(1, share), score });
    }
  }
  return found
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(({ score: _, ...match }) => match);
}

/** Nunca dice «todas» si alguna se queda fuera. */
export const shareText = (share: number): string =>
  share > 0.9999 ? 'Todas las notas' : `${Math.min(99, Math.round(share * 100))} % de las notas`;
