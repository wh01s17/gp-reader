export const LOWEST_KEY = 21;
export const HIGHEST_KEY = 108;

const BLACK = [1, 3, 6, 8, 10];
export const isBlackKey = (midi: number) => BLACK.includes(((midi % 12) + 12) % 12);

export interface Key {
  midi: number;
  black: boolean;
  /** Borde izquierdo y ancho, contando en teclas blancas. */
  x: number;
  width: number;
}

const BLACK_WIDTH = 0.6;

/** Teclas de `low` a `high`. Ambas deben ser blancas. */
export function keyboardLayout(low: number, high: number): { keys: Key[]; whites: number } {
  const keys: Key[] = [];
  let whites = 0;
  for (let midi = low; midi <= high; midi++) {
    if (isBlackKey(midi))
      keys.push({ midi, black: true, x: whites - BLACK_WIDTH / 2, width: BLACK_WIDTH });
    else {
      keys.push({ midi, black: false, x: whites, width: 1 });
      whites += 1;
    }
  }
  return { keys, whites };
}

const MIN_OCTAVES = 3;

/** Octavas completas que cubren las notas de una pista, sin salir de las 88 teclas. */
export function fitRange(low: number, high: number): { low: number; high: number } {
  let from = Math.floor(low / 12);
  let to = Math.floor(high / 12);
  while (to - from + 1 < MIN_OCTAVES) {
    if ((to - from) % 2 === 0) to += 1;
    else from -= 1;
  }
  return {
    low: Math.max(LOWEST_KEY, Math.min(from * 12, HIGHEST_KEY - 12)),
    high: Math.min(HIGHEST_KEY, Math.max(to * 12 + 11, LOWEST_KEY + 12 + 2)),
  };
}
