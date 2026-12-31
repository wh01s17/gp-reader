/** Dónde tocar un pasaje entero para que la mano se mueva lo menos posible. */

export interface Place {
  /** 1 es la más aguda. */
  string: number;
  /** Desde la cejilla. */
  fret: number;
}

export interface Moment {
  /** Alturas que suenan juntas, en MIDI, con la afinación del instrumento. */
  midis: readonly number[];
  /** Por nota: la que ya no se puede mover, porque su sonido depende del lugar. */
  fixed?: readonly (Place | null)[];
  /** Por nota: a cuál del momento anterior viene ligada o deslizada. Va en su misma cuerda. */
  from?: readonly (number | null)[];
}

const LAST_FRET = 24;
/** Más abierta, la mano no llega. */
const REACH = 5;
/** Cuántas formas de cada momento se comparan. */
const KEPT = 24;

/** Desde el índice hacia arriba, cuatro trastes quedan bajo los dedos; hacia atrás hay que mover la mano. */
const farFrom = (near: number, fret: number) =>
  fret < near ? (near - fret) * 3 : Math.max(0, fret - near - 3) * 2;

interface Shape {
  places: Place[];
  /** El dedo índice. `null` si todo va al aire: la mano queda libre. */
  hand: number | null;
  effort: number;
}

/** Las formas de tocar un momento, las más cómodas primero. */
function shapesOf(
  moment: Moment,
  tuning: readonly number[],
  capo: number,
  near: number | null,
): Shape[] {
  const found: Shape[] = [];
  const from = (index: number, places: Place[]): void => {
    if (index === moment.midis.length) {
      const pressed = places.flatMap(({ fret }) => (fret ? [fret] : []));
      const low = pressed.length ? Math.min(...pressed) : null;
      const span = low === null ? 0 : Math.max(...pressed) - low;
      const still = moment.fixed?.some(Boolean);
      if (span >= REACH && !still) return;
      const open = places.length - pressed.length;
      const strings = places.map(({ string }) => string);
      const skipped = Math.max(...strings) - Math.min(...strings) + 1 - strings.length;
      const effort =
        span * span * 0.4 +
        skipped * 0.6 +
        (low ?? 0) * 0.08 +
        // Donde se pidió, y sin cuerdas al aire que saquen de ahí.
        (near === null ? 0 : (low === null ? 0 : farFrom(near, low)) + open * 10) +
        // Al aire con la mano lejos, suenan distinto y quedan vibrando.
        (low !== null && low > 4 ? open * 1.5 : 0);
      found.push({ places, hand: low, effort });
      return;
    }
    const still = moment.fixed?.[index];
    const midi = moment.midis[index] ?? 0;
    const options = still
      ? [still]
      : tuning.map((open, i) => ({ string: i + 1, fret: midi - open - capo }));
    for (const place of options) {
      if (!still && (place.fret < 0 || place.fret + capo > LAST_FRET)) continue;
      if (places.some(({ string }) => string === place.string)) continue;
      from(index + 1, [...places, place]);
    }
  };
  from(0, []);
  return found.sort((a, b) => a.effort - b.effort).slice(0, KEPT);
}

/** Lo que cuesta pasar de una forma a otra, con la mano que venía de antes. */
function change(before: Shape, hand: number | null, after: Shape, moment: Moment): number {
  const broken = (moment.from ?? []).filter(
    (origin, i) => origin !== null && before.places[origin]?.string !== after.places[i]?.string,
  ).length;
  const shift =
    hand === null || after.hand === null
      ? 0
      : // Cuatro dedos cubren cuatro trastes sin mover la mano.
        Math.max(0, Math.abs(after.hand - hand) - (after.places.length > 1 ? 0 : 3));
  const middle = ({ places }: Shape) =>
    places.reduce((sum, { string }) => sum + string, 0) / places.length;
  return broken * 40 + shift * 1.5 + Math.abs(middle(after) - middle(before)) * 0.25;
}

/**
 * Un lugar para cada nota de cada momento. `near` es el traste donde se quiere tocar; sin él, el más cómodo.
 * `null` donde no hay forma de tocar ese momento: queda como está.
 */
export function handPath(
  moments: readonly Moment[],
  tuning: readonly number[],
  capo: number,
  near: number | null = null,
): (Place[] | null)[] {
  interface Step {
    shape: Shape;
    cost: number;
    /** Dónde quedó la mano, aunque este momento sea al aire. */
    hand: number | null;
    before: Step | null;
  }
  let last: Step[] = [];
  const skipped = new Set<number>();
  moments.forEach((moment, i) => {
    const shapes = moment.midis.length ? shapesOf(moment, tuning, capo, near) : [];
    if (!shapes.length) {
      skipped.add(i);
      return;
    }
    // Lo que venía de un momento que no se pudo tocar ya no obliga a nada.
    const free = skipped.has(i - 1) ? { ...moment, from: undefined } : moment;
    last = shapes.map((shape) => {
      let best: Step = { shape, cost: shape.effort, hand: shape.hand, before: null };
      last.forEach((step, n) => {
        const cost = step.cost + shape.effort + change(step.shape, step.hand, shape, free);
        if (n && cost >= best.cost) return;
        best = { shape, cost, hand: shape.hand ?? step.hand, before: step };
      });
      return best;
    });
  });
  const path: (Place[] | null)[] = moments.map(() => null);
  let step: Step | null = last.reduce<Step | null>(
    (best, each) => (best && best.cost <= each.cost ? best : each),
    null,
  );
  for (let i = moments.length - 1; i >= 0; i--) {
    if (skipped.has(i) || !step) continue;
    path[i] = step.shape.places;
    step = step.before;
  }
  return path;
}
