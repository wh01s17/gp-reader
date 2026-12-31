export interface Meter {
  numerator: number;
  denominator: number;
}

const WHOLE_TICKS = 3840;

/** En qué pulso del compás se está, y qué parte de él queda. */
export function pulseAt(
  tick: number,
  barStart: number,
  { denominator }: Meter,
): { beat: number; left: number } {
  const pulses = Math.max(0, ((tick - barStart) * denominator) / WHOLE_TICKS);
  const beat = Math.floor(pulses);
  return { beat, left: 1 - (pulses - beat) };
}

/** Pulsos acentuados de cada compás, contados desde 0: `{ '4/4': [0, 2] }`. */
export type Accents = Readonly<Record<string, readonly number[]>>;

export const SUBDIVISIONS = [1, 2, 3, 4] as const;
/** En cuántos clics se parte cada pulso. */
export type Subdivision = (typeof SUBDIVISIONS)[number];

export const meterName = ({ numerator, denominator }: Meter) => `${numerator}/${denominator}`;

/** El primer pulso, y uno de cada tres en los compases compuestos: 6/8 se siente en dos. */
function usualAccents({ numerator, denominator }: Meter): number[] {
  const compound = denominator >= 8 && numerator > 3 && numerator % 3 === 0;
  return Array.from({ length: compound ? numerator / 3 : 1 }, (_, i) => i * 3);
}

export const accentsOf = (meter: Meter, accents: Accents): readonly number[] =>
  accents[meterName(meter)] ?? usualAccents(meter);

/** Pone o quita el acento de un pulso. Lo que coincide con lo habitual no se guarda. */
export function toggleAccent(meter: Meter, accents: Accents, beat: number): Accents {
  const now = accentsOf(meter, accents);
  const next = now.includes(beat)
    ? now.filter((other) => other !== beat)
    : [...now, beat].sort((a, b) => a - b);
  const { [meterName(meter)]: _, ...others } = accents;
  return next.join() === usualAccents(meter).join()
    ? others
    : { ...others, [meterName(meter)]: next };
}

const FIGURES = ['Redondas', 'Blancas', 'Negras', 'Corcheas', 'Semicorcheas', 'Fusas', 'Semifusas'];

/** La figura que marca el clic: en 4/4 partido en dos, corcheas; en 6/8, semicorcheas. */
export function figureName({ denominator }: Meter, subdivision: Subdivision): string {
  if (subdivision === 3) return 'Tresillos';
  return FIGURES[Math.log2(denominator * subdivision)] ?? `${subdivision} por pulso`;
}

export const readSubdivision = (value: unknown): Subdivision =>
  SUBDIVISIONS.find((n) => n === value) ?? 1;

/** Lo guardado en el navegador, sin lo que no sirva. */
export function readAccents(value: unknown): Accents {
  if (!value || typeof value !== 'object') return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      ([meter, beats]) =>
        /^\d+\/\d+$/.test(meter) &&
        Array.isArray(beats) &&
        beats.every((beat) => Number.isInteger(beat) && beat >= 0),
    ),
  );
}
