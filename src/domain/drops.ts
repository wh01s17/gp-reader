import { CHORD_STEPS, type Chord } from './chords';
import type { Frets } from './voicings';

/**
 * Las cuatro notas del acorde lo más juntas posible, con algunas bajadas una octava: `lowered` las cuenta desde la
 * más aguda. `strings` son las cuerdas donde caen, desde la más aguda del grupo.
 */
export const DROPS = [
  { name: 'Drop 2', lowered: [2], strings: [0, 1, 2, 3] },
  { name: 'Drop 3', lowered: [3], strings: [0, 1, 2, 4] },
  { name: 'Drop 2/4', lowered: [2, 4], strings: [0, 1, 3, 4] },
] as const;
export type Drop = (typeof DROPS)[number];

const NOTES = 4;
/** Del primer dedo al último, en trastes. Más abierta, la mano no llega. */
const REACH = 4;
const FIFTH = 7;

/** Con novena son cinco: la quinta es la que menos falta hace. */
function fourSteps(type: string): readonly number[] | null {
  const full = CHORD_STEPS[type] ?? [];
  const steps = full.length > NOTES ? full.filter((step) => step !== FIFTH) : full;
  return steps.length === NOTES ? steps : null;
}

/** Uno por cada nota que puede ir en el bajo, en MIDI y de grave a agudo. Vacío si el acorde no tiene cuatro notas. */
export function dropChords({ root, type }: Chord, { lowered }: Drop): number[][] {
  const steps = fourSteps(type);
  if (!steps) return [];
  const base = 60 + (root > 6 ? root - 12 : root);
  const isLowered = (i: number) => (lowered as readonly number[]).includes(NOTES - i);
  return steps
    .map((_, turn) =>
      [...steps.slice(turn), ...steps.slice(0, turn).map((step) => step + 12)]
        .map((step, i) => base + step - (isLowered(i) ? 12 : 0))
        .sort((a, b) => a - b),
    )
    .sort((a, b) => fromRoot(a, root) - fromRoot(b, root));
}

const fromRoot = ([bass = 0]: number[], root: number) => (bass - root + 120) % 12;

/**
 * Cada fila en un grupo de cuerdas, del más grave al más agudo; cada columna con un bajo, en el orden de
 * `dropChords`. `null` donde la mano no alcanza; los grupos donde no
 * alcanza ninguno no van. `tuning` va desde la cuerda más aguda.
 */
export function dropShapes(
  tuning: readonly number[],
  capo: number,
  chord: Chord,
  drop: Drop,
): (Frets | null)[][] {
  const chords = dropChords(chord, drop);
  // En un ukelele, la cuerda de más abajo no es la más aguda.
  const byPitch = tuning
    .map((midi, string) => ({ string, open: midi + capo }))
    .sort((a, b) => b.open - a.open);
  const groups = byPitch
    .map((_, top) => drop.strings.map((string) => byPitch[top + string]))
    .filter((group) => group.every((each) => each !== undefined))
    .reverse();
  const rows = groups.map((group) =>
    chords.map((midis) => {
      const high = [...midis].reverse();
      const exact = group.map((each, i) => (high[i] ?? 0) - (each?.open ?? 0));
      const [low, top] = [Math.min(...exact), Math.max(...exact)];
      if (top - low > REACH) return null;
      // En la octava más cerca de la cejuela.
      const move = -Math.floor(low / 12) * 12;
      const frets: Frets = tuning.map(() => null);
      group.forEach((each, i) => {
        if (each) frets[each.string] = (exact[i] ?? 0) + move;
      });
      return frets;
    }),
  );
  return rows.filter((row) => row.some(Boolean));
}
