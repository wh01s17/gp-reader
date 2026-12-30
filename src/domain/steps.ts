/** Margen en ticks: al buscar una posición, el sintetizador puede redondear. */
const ROUNDING = 10;

/**
 * Punto anterior o siguiente a `tick` entre los inicios dados, en orden ascendente.
 * Con `grace`, retroceder dentro de ese margen salta al anterior en vez de repetir el mismo.
 */
export function nextStart(
  starts: number[],
  tick: number,
  direction: 1 | -1,
  grace = 0,
): number | undefined {
  return direction === 1
    ? starts.find((start) => start > tick + ROUNDING)
    : (starts.findLast((start) => start < tick - ROUNDING - grace) ?? starts[0]);
}
