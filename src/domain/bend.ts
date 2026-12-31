/** Un punto de la curva de un bend: cuándo, de 0 a 60 a lo largo de la nota, y cuánto sube, en cuartos de tono. */
export interface CurvePoint {
  at: number;
  value: number;
}

export const CURVE_END = 60;
export const CURVE_TOP = 12;
export const TONE = 4;
/** Los puntos se mueven de a una vigésima parte de la nota, y nunca quedan uno sobre otro. */
export const CURVE_STEP = 3;

export type BendShape = 'bend' | 'bendRelease' | 'prebend' | 'prebendRelease';

const SHAPES: Record<BendShape, (peak: number) => CurvePoint[]> = {
  bend: (peak) => [
    { at: 0, value: 0 },
    { at: 15, value: peak },
  ],
  bendRelease: (peak) => [
    { at: 0, value: 0 },
    { at: 15, value: peak },
    { at: 30, value: peak },
    { at: 45, value: 0 },
  ],
  prebend: (peak) => [
    { at: 0, value: peak },
    { at: CURVE_END, value: peak },
  ],
  prebendRelease: (peak) => [
    { at: 0, value: peak },
    { at: 30, value: 0 },
  ],
};
export const bendCurve = (shape: BendShape, peak = TONE): CurvePoint[] => SHAPES[shape](peak);

export const peakOf = (points: readonly CurvePoint[]): number =>
  Math.max(0, ...points.map(({ value }) => value));

/** Otra altura máxima. Lo que no llegaba a la cima sigue donde estaba, si cabe. */
export function withPeak(points: readonly CurvePoint[], peak: number): CurvePoint[] {
  const before = peakOf(points);
  return points.map(({ at, value }) => ({
    at,
    value: value === before ? peak : Math.min(value, peak),
  }));
}

const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));
const snap = (value: number, step: number) => Math.round(value / step) * step;

/** Lleva un punto a otro lugar, sin pasar a los de al lado. Los dos de la cima suben y bajan juntos. */
export function movePoint(
  points: readonly CurvePoint[],
  index: number,
  at: number,
  value: number,
): CurvePoint[] {
  const least = index ? (points[index - 1]?.at ?? 0) + CURVE_STEP : 0;
  const most = (points[index + 1]?.at ?? CURVE_END + CURVE_STEP) - CURVE_STEP;
  const height = clamp(Math.round(value), 0, CURVE_TOP);
  const top = points.length === 4 && (index === 1 || index === 2) ? [1, 2] : [index];
  const moved = points.map((point, i) => ({
    at: i === index && least <= most ? clamp(snap(at, CURVE_STEP), least, most) : point.at,
    value: top.includes(i) ? height : point.value,
  }));
  // Sin subir nada, no sería un bend.
  return peakOf(moved) ? moved : points.map((point) => ({ ...point }));
}

export const sameCurve = (a: readonly CurvePoint[], b: readonly CurvePoint[]): boolean =>
  a.length === b.length &&
  a.every((point, i) => point.at === b[i]?.at && point.value === b[i]?.value);

/** Lo que más se usa, en cuartos de tono. */
export const BEND_PEAKS = [1, 2, 4, 6, 8] as const;

const QUARTERS = ['', '¼', '½', '¾'];
export function toneName(value: number): string {
  const whole = Math.floor(value / TONE);
  const text = [whole || '', QUARTERS[value % TONE]].filter(Boolean).join(' ') || '0';
  return `${text} ${value > 0 && value <= TONE ? 'tono' : 'tonos'}`;
}
