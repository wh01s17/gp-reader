import { contrast } from './color';

export interface KeyboardFinish {
  name: string;
  /** Las teclas blancas y negras de un piano, aunque aquí tengan otro color. */
  white: string;
  black: string;
  /** Nombres de notas sobre las blancas. */
  text: string;
  /** El canto de las blancas, y la separación entre ellas. */
  edge: string;
}

/**
 * `theme` y `colors` usan los colores del tema; con el segundo, cada nota lleva el color de su cuerda,
 * igual que en el mástil. Los demás imitan un instrumento.
 */
export const KEYBOARD_FINISHES = {
  theme: null,
  colors: null,
  piano: { name: 'Piano', white: '#f7f5ef', black: '#17171a', text: '#2a2a2e', edge: '#b9b5a8' },
  aged: { name: 'Marfil', white: '#ead9b0', black: '#2b1d14', text: '#3a281a', edge: '#b59b68' },
  inverted: {
    name: 'Invertido',
    white: '#26262b',
    black: '#efece4',
    text: '#efece4',
    edge: '#5a5a63',
  },
  harpsichord: {
    name: 'Clavecín',
    white: '#4a2c1c',
    black: '#ecdfc3',
    text: '#f6e9d3',
    edge: '#8a5b3c',
  },
  wood: { name: 'Madera', white: '#d3a068', black: '#4a2a17', text: '#2b1609', edge: '#94683a' },
  blue: { name: 'Azul', white: '#cfdff5', black: '#173a6b', text: '#12305a', edge: '#8ba6cc' },
  red: { name: 'Rojo', white: '#f3d6d3', black: '#6e1720', text: '#5b121a', edge: '#c69591' },
  green: { name: 'Verde', white: '#cfe6d9', black: '#17493a', text: '#113a2e', edge: '#8bb39f' },
  purple: { name: 'Morado', white: '#e0d5f0', black: '#43246b', text: '#371c5a', edge: '#aa97c7' },
  pink: { name: 'Rosado', white: '#fbdce8', black: '#7a2450', text: '#641b40', edge: '#d29bb3' },
} as const satisfies Record<string, KeyboardFinish | null>;

export type KeyboardStyle = keyof typeof KEYBOARD_FINISHES;
export const KEYBOARD_STYLES = Object.keys(KEYBOARD_FINISHES) as KeyboardStyle[];
export const keyboardFinishOf = (style: KeyboardStyle): KeyboardFinish | null =>
  KEYBOARD_FINISHES[style];

/** Variables CSS del teclado. Vacías sin acabado: valen las del tema. */
export function keyboardVariables(
  finish: KeyboardFinish | null,
  speed: string,
): Record<string, string> {
  if (!finish) return {};
  return {
    '--key-white': finish.white,
    '--key-black': finish.black,
    '--key-text': finish.text,
    '--key-edge': finish.edge,
    '--key-line': finish.edge,
    // La tecla que suena se distingue de las vecinas aunque su color se les parezca.
    ...(contrast(speed, finish.white) < 3 && { '--key-ring': finish.text }),
  };
}
