import type { BarRange } from './types';

/** Ordena y limita un rango de compases a los que existen. */
export function normalizeRange(a: number, b: number, barCount: number): BarRange {
  const last = Math.max(0, barCount - 1);
  const clamp = (n: number) => Math.min(last, Math.max(0, Math.round(Number.isFinite(n) ? n : 0)));
  const x = clamp(a);
  const y = clamp(b);
  return { start: Math.min(x, y), end: Math.max(x, y) };
}

export function rangeContains(range: BarRange, bar: number): boolean {
  return bar >= range.start && bar <= range.end;
}
