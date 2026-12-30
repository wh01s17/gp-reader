type Side = 'top' | 'bottom';

interface Layout {
  name: string;
  /** De qué lado de la hoja va cada uno. */
  neck: Side;
  keyboard: Side;
  /** En la misma fila: el mástil a la izquierda y el teclado a la derecha. */
  row: boolean;
}

/** En pares: con el mástil o la fila arriba, y abajo. */
export const LAYOUTS = {
  'neck-top': {
    name: 'Mástil arriba, teclado abajo',
    neck: 'top',
    keyboard: 'bottom',
    row: false,
  },
  'stack-top': { name: 'Apilados arriba', neck: 'top', keyboard: 'top', row: false },
  'row-top': { name: 'En fila arriba', neck: 'top', keyboard: 'top', row: true },
  'neck-bottom': {
    name: 'Teclado arriba, mástil abajo',
    neck: 'bottom',
    keyboard: 'top',
    row: false,
  },
  'stack-bottom': { name: 'Apilados abajo', neck: 'bottom', keyboard: 'bottom', row: false },
  'row-bottom': { name: 'En fila abajo', neck: 'bottom', keyboard: 'bottom', row: true },
} as const satisfies Record<string, Layout>;

export type LayoutId = keyof typeof LAYOUTS;
export const LAYOUT_IDS = Object.keys(LAYOUTS) as LayoutId[];
export const layoutOf = (id: LayoutId): Layout => LAYOUTS[id];

/** Ancho mínimo, en píxeles, con el que se leen el mástil y el teclado de una fila. */
export const MIN_NECK = 580;
export const MIN_KEYBOARD = 340;
/** Lo que ocupa el divisor. */
export const DIVIDER = 24;

/** Si no caben los dos, la fila se apila. */
export const fitsRow = (width: number) => width >= MIN_NECK + DIVIDER + MIN_KEYBOARD;

/** Parte del ancho para el mástil, sin dejar a ninguno bajo su mínimo. */
export function splitRow(share: number, width: number): number {
  const free = width - DIVIDER;
  return Math.min(1 - MIN_KEYBOARD / free, Math.max(MIN_NECK / free, share));
}
