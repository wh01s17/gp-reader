/** Pasar de tiempos sueltos a figuras. Todo se cuenta en partes de una negra. */

/** Alcanza para fusas y para tresillos de corchea y de semicorchea. */
export const QUARTER_PARTS = 24;

/** Un pulso, o lo que quede de él al final del compás. */
export interface Pulse {
  start: number;
  length: number;
  /** En 6/8 y parecidos, donde el pulso es una negra con puntillo. */
  compound: boolean;
}

/** Cuánto cuesta leer cada subdivisión: una más fina tiene que calzar bastante mejor. */
const STRAIGHT: [step: number, cost: number][] = [
  [12, 0],
  [6, 0.8],
  [3, 2.5],
];
const TRIPLETS: [step: number, cost: number][] = [
  [8, 1.2],
  [4, 2.5],
];

/** En cuántas partes se divide el pulso, según dónde empieza lo que suena en él. */
export function stepOf(pulse: Pulse, onsets: readonly number[]): number {
  if (!onsets.length) return 12;
  const whole = pulse.length === QUARTER_PARTS && !pulse.compound;
  const options = whole ? [...STRAIGHT, ...TRIPLETS] : STRAIGHT;
  const inside = [...new Set(onsets.map((at) => Math.round((at - pulse.start) * 2) / 2))];
  let best = 12;
  let least = Number.POSITIVE_INFINITY;
  for (const [step, cost] of options) {
    const away = inside.reduce((sum, at) => sum + Math.abs(at - Math.round(at / step) * step), 0);
    if (away + cost >= least) continue;
    least = away + cost;
    best = step;
  }
  return best;
}

export interface Figure {
  /** 1 es una redonda, 4 una negra. */
  duration: number;
  dotted: boolean;
  triplet: boolean;
  length: number;
}

const figure = (length: number, duration: number, dotted = false, triplet = false): Figure => ({
  length,
  duration,
  dotted,
  triplet,
});
/** De la más larga a la más corta. */
const LONG = [
  figure(96, 1),
  figure(72, 2, true),
  figure(48, 2),
  figure(36, 4, true),
  figure(24, 4),
];
const SHORT = [
  figure(18, 8, true),
  figure(12, 8),
  figure(9, 16, true),
  figure(6, 16),
  figure(3, 32),
];
const TRIPLET = [figure(16, 4, false, true), figure(8, 8, false, true), figure(4, 16, false, true)];

/**
 * Las figuras que llenan de `start` a `end`, que van unidas con ligaduras. No cruzan un pulso a la mitad, salvo una
 * síncopa sencilla: así se ve dónde cae cada pulso. `stepAt` da la subdivisión del pulso que empieza ahí.
 */
export function figuresIn(
  start: number,
  end: number,
  pulses: readonly Pulse[],
  stepAt: (pulse: Pulse) => number,
): Figure[] {
  const figures: Figure[] = [];
  let at = start;
  while (at < end) {
    const from = at;
    const pulse = pulses.find((each) => from >= each.start && from < each.start + each.length);
    if (!pulse) break;
    const left = end - from;
    const step = stepAt(pulse);
    const isTriplet = step === 8 || step === 4;
    const offset = from - pulse.start;
    const landsWell = ({ length }: Figure) => {
      const to = from + length;
      const last = pulses.find((each) => to > each.start && to < each.start + each.length);
      // Terminar dentro de un pulso exige que ese pulso se divida en mitades.
      return !last || (![8, 4].includes(stepAt(last)) && (to - last.start) % 12 === 0);
    };
    let found: Figure | undefined;
    if (offset === 0) found = LONG.find((each) => each.length <= left && landsWell(each));
    // La síncopa: una negra a contratiempo, sola.
    else if (offset === 12 && !isTriplet && !pulse.compound && (left === 24 || left === 36))
      found = LONG.find((each) => each.length === left && landsWell(each));
    if (!found) {
      const room = Math.min(left, pulse.length - offset);
      found = (isTriplet && room < QUARTER_PARTS ? TRIPLET : SHORT).find(
        (each) => each.length <= room && (isTriplet || offset % Math.min(each.length, 6) === 0),
      );
    }
    if (!found) break;
    figures.push(found);
    at += found.length;
  }
  return figures;
}
