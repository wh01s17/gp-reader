import { contrast } from './color';

type Inlay = 'dot' | 'block' | 'trapezoid' | 'diamond' | 'none';

export interface NeckFinish {
  name: string;
  /** Color de la madera y el de su veta. */
  wood: string;
  grain: string;
  /** Nombres de notas escritos sobre la madera. */
  text: string;
  fret: string;
  nut: string;
  inlay: string;
  inlayShape: Inlay;
  /** También hay marca en el primer traste. */
  firstInlay?: boolean;
  /** Cuerdas lisas y entorchadas, y desde cuál empiezan estas en una guitarra. */
  plain: string;
  wound: string;
  woundFrom: number;
}

const ELECTRIC = {
  fret: '#c9ccd2',
  nut: '#ece5d3',
  plain: '#d3d6db',
  wound: '#b3b7be',
  woundFrom: 4,
} as const;

/**
 * `strings` y `theme` usan los colores del tema: el primero, con una cuerda de cada color, como
 * el mástil del inicio. Los demás imitan un instrumento.
 */
export const NECK_FINISHES = {
  theme: null,
  strings: null,
  rosewood: {
    ...ELECTRIC,
    name: 'Palisandro',
    wood: '#4a2f24',
    grain: '#2f1c15',
    text: '#f3e6d8',
    inlay: '#ded8c8',
    inlayShape: 'dot',
  },
  maple: {
    ...ELECTRIC,
    name: 'Arce',
    wood: '#d9a864',
    grain: '#b98443',
    text: '#2b1a0c',
    fret: '#75777c',
    inlay: '#2b2019',
    inlayShape: 'dot',
    plain: '#5f6268',
    wound: '#4d5056',
  },
  roasted: {
    ...ELECTRIC,
    name: 'Arce tostado',
    wood: '#8a5630',
    grain: '#6b3f20',
    text: '#fff3e4',
    fret: '#dcdee2',
    inlay: '#f3e9d6',
    inlayShape: 'dot',
    plain: '#e2e4e8',
    wound: '#c3c6cc',
  },
  ebony: {
    ...ELECTRIC,
    name: 'Ébano',
    wood: '#211d1d',
    grain: '#110f0f',
    text: '#f1ece6',
    inlay: '#a3ada8',
    inlayShape: 'block',
    firstInlay: true,
  },
  acoustic: {
    ...ELECTRIC,
    name: 'Acústica',
    wood: '#5b3a26',
    grain: '#3b2416',
    text: '#f8ead9',
    inlay: '#ece3cf',
    inlayShape: 'diamond',
    // Cuerdas de bronce: solo las dos primeras son lisas.
    wound: '#d08f4c',
    woundFrom: 3,
  },
  classical: {
    ...ELECTRIC,
    name: 'Clásica',
    wood: '#38251d',
    grain: '#231611',
    text: '#f3e6d8',
    fret: '#c8b27a',
    // Sin marcas en el diapasón, y nailon en las tres primeras.
    inlay: '#38251d',
    inlayShape: 'none',
    plain: '#efe6d0',
    wound: '#b9bcc2',
  },
  blue: {
    ...ELECTRIC,
    name: 'Azul',
    wood: '#173a6b',
    grain: '#0f2850',
    text: '#e9f1fd',
    inlay: '#9db4d3',
    inlayShape: 'trapezoid',
  },
  red: {
    ...ELECTRIC,
    name: 'Rojo',
    wood: '#6e1720',
    grain: '#4b0d14',
    text: '#fdeced',
    inlay: '#d0aca1',
    inlayShape: 'trapezoid',
  },
  green: {
    ...ELECTRIC,
    name: 'Verde',
    wood: '#17493a',
    grain: '#0d3127',
    text: '#e8f6ef',
    inlay: '#d9e8dc',
    inlayShape: 'dot',
  },
  purple: {
    ...ELECTRIC,
    name: 'Morado',
    wood: '#43246b',
    grain: '#2f174f',
    text: '#f3ebfd',
    inlay: '#b5a3cd',
    inlayShape: 'trapezoid',
  },
  white: {
    ...ELECTRIC,
    name: 'Blanco',
    wood: '#e9e6de',
    grain: '#d3cfc3',
    text: '#22252b',
    fret: '#83868d',
    nut: '#3a3d43',
    inlay: '#34373e',
    inlayShape: 'block',
    plain: '#6d7077',
    wound: '#585b62',
  },
} as const satisfies Record<string, NeckFinish | null>;

export type NeckStyle = keyof typeof NECK_FINISHES;
export const NECK_STYLES = Object.keys(NECK_FINISHES) as NeckStyle[];
export const finishOf = (style: NeckStyle): NeckFinish | null => NECK_FINISHES[style];

/** Variables CSS del mástil. Vacías con `theme`: valen las del tema. */
export function finishVariables(finish: NeckFinish | null, speed: string): Record<string, string> {
  if (!finish) return {};
  return {
    '--neck-wood': finish.wood,
    '--neck-text': finish.text,
    '--neck-fret': finish.fret,
    '--neck-nut': finish.nut,
    '--neck-inlay': finish.inlay,
    '--neck-plain': finish.plain,
    '--neck-wound': finish.wound,
    // La nota que suena debe saltar a la vista aunque su color se parezca al de la madera.
    ...(contrast(speed, finish.wood) < 3.5 && { '--neck-ring': finish.text }),
  };
}
