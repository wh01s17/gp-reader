/** Alturas en el pentagrama. Una línea o espacio es un número: 0 es la línea de arriba y crece hacia abajo. */

/** Cómo se escribe una altura. */
export interface Spelling {
  /** Grado sin alteración, contado desde Do de la octava 0: Do4 es 28. */
  step: number;
  /** Semitonos: 1 sostenido, -1 bemol. */
  alter: number;
}

export const BOTTOM_LINE = 8;
/** Hasta dónde llegan las líneas adicionales que se pueden usar. */
export const HIGHEST = -14;
export const LOWEST = 20;

const SEMITONES = [0, 2, 4, 5, 7, 9, 11];
const SHARP_ORDER = [3, 0, 4, 1, 5, 2, 6];
const degreeOf = (step: number) => ((step % 7) + 7) % 7;

/** Lo que la armadura le hace a ese grado. `fifths`: sostenidos, o bemoles si es negativo. */
export function keyAlter(fifths: number, step: number): number {
  const degree = degreeOf(step);
  if (fifths > 0) return SHARP_ORDER.indexOf(degree) < fifths ? 1 : 0;
  return SHARP_ORDER.toReversed().indexOf(degree) < -fifths ? -1 : 0;
}

export const midiOf = ({ step, alter }: Spelling): number =>
  (Math.floor(step / 7) + 1) * 12 + (SEMITONES[degreeOf(step)] ?? 0) + alter;

/** Como lo escribe alphaTab: con la alteración pedida si existe, si no la de la armadura. */
export function spell(value: number, fifths: number, wanted: number | null = null): Spelling {
  const near = Math.round(((value - 12) * 7) / 12);
  const options: Spelling[] = [];
  for (let step = near - 3; step <= near + 3; step++) {
    const alter = value - midiOf({ step, alter: 0 });
    if (Math.abs(alter) <= 2) options.push({ step, alter });
  }
  const preferred = fifths < 0 ? -1 : 1;
  return (
    options.find(({ alter }) => alter === wanted) ??
    options.find(({ step, alter }) => alter === keyAlter(fifths, step)) ??
    options.find(({ alter }) => alter === 0) ??
    options.find(({ alter }) => alter === preferred) ?? { step: near, alter: 0 }
  );
}

/** El grado de la línea de arriba. En el orden de alphaTab: neutra, Do en 3.ª, Do en 4.ª, Fa y Sol. */
const TOP_STEPS = [38, 32, 30, 26, 38];
const topOf = (clef: number) => TOP_STEPS[clef] ?? 38;
export const lineOf = (step: number, clef: number): number => topOf(clef) - step;
export const stepAt = (line: number, clef: number): number => topOf(clef) - line;

/** La línea con esa letra (0 es Do) más cercana a donde se está. */
export function nearestLine(line: number, clef: number, degree: number): number {
  const step = stepAt(line, clef);
  const up = (degree - degreeOf(step) + 7) % 7;
  return line - (up > 3 ? up - 7 : up);
}

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const LATIN = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
const SIGNS: Record<number, string> = { [-2]: '♭♭', [-1]: '♭', 1: '♯', 2: '♯♯' };

export const spellingName = ({ step, alter }: Spelling, latin: boolean): string =>
  `${(latin ? LATIN : LETTERS)[degreeOf(step)]}${SIGNS[alter] ?? ''}`;

const LAST_FRET = 24;
/** Más allá de esta posición, una cuerda al aire obliga a saltar. */
const NEAR_NUT = 5;

/**
 * Cuerda y traste para una altura: lo más cerca posible de donde está la mano. `taken` son las cuerdas que ya
 * tienen nota. `null` si no se alcanza.
 */
export function fingering(
  midi: number,
  tuning: readonly number[],
  capo: number,
  hand: number,
  taken: readonly number[] = [],
): { string: number; fret: number } | null {
  const effort = (fret: number) =>
    fret === 0 ? (hand > NEAR_NUT ? NEAR_NUT : 0) : Math.abs(fret - hand);
  const options = tuning
    .map((open, i) => ({ string: i + 1, fret: midi - open - capo }))
    .filter(({ string, fret }) => fret >= 0 && fret + capo <= LAST_FRET && !taken.includes(string))
    .sort((a, b) => effort(a.fret) - effort(b.fret) || a.fret - b.fret);
  return options[0] ?? null;
}
