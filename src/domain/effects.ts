import type { BendShape } from './bend';

/** Cómo se toca una nota, además de su altura y su duración. */
interface Effect {
  name: string;
  /** Qué hace, para quien no conoce el nombre. */
  hint: string;
  key?: string;
  /** Solo tiene sentido sobre una cuerda. */
  strings?: true;
  /** Dibujo de 24 por 24. */
  icon: string;
}

export const EFFECTS = {
  hammer: {
    name: 'Ligado',
    hint: 'Hammer-on o pull-off hacia la nota siguiente',
    key: 'H',
    strings: true,
    icon: 'M3 14C6 6 18 6 21 14M5 19h.01M19 19h.01',
  },
  slide: {
    name: 'Slide ligado',
    hint: 'Desliza hasta la nota siguiente, sin volver a pulsarla',
    key: 'S',
    strings: true,
    icon: 'M4 20 20 11M4 10C7 3 17 3 20 6',
  },
  shift: {
    name: 'Slide',
    hint: 'Desliza hasta la nota siguiente y la pulsa',
    key: 'Alt + S',
    strings: true,
    icon: 'M4 19 20 5',
  },
  inBelow: {
    name: 'Entrar desde abajo',
    hint: 'Llega a la nota deslizando desde un traste más grave',
    strings: true,
    icon: 'M3 19 12 11M17 9h.01M14 9a3 2.5 0 1 0 6 0 3 2.5 0 0 0-6 0z',
  },
  inAbove: {
    name: 'Entrar desde arriba',
    hint: 'Llega a la nota deslizando desde un traste más agudo',
    strings: true,
    icon: 'M3 5l9 8M14 15a3 2.5 0 1 0 6 0 3 2.5 0 0 0-6 0z',
  },
  outDown: {
    name: 'Salir hacia abajo',
    hint: 'Suelta la nota deslizando hacia los graves',
    strings: true,
    icon: 'M4 9a3 2.5 0 1 0 6 0 3 2.5 0 0 0-6 0zM12 11l9 8',
  },
  outUp: {
    name: 'Salir hacia arriba',
    hint: 'Suelta la nota deslizando hacia los agudos',
    strings: true,
    icon: 'M4 15a3 2.5 0 1 0 6 0 3 2.5 0 0 0-6 0zM12 13l9-8',
  },
  vibrato: {
    name: 'Vibrato',
    hint: 'La altura ondula un poco',
    key: 'V',
    icon: 'M2 13c2-4 3-4 5 0s3 4 5 0 3-4 5 0 3 4 5 0',
  },
  wideVibrato: {
    name: 'Vibrato amplio',
    hint: 'La altura ondula bastante',
    icon: 'M2 12c2-9 3-9 5 0s3 9 5 0 3-9 5 0 3 9 5 0',
  },
  letRing: {
    name: 'Dejar sonar',
    hint: 'Let ring: la nota sigue sonando sobre las que vienen',
    key: 'I',
    strings: true,
    icon: 'M3 12a3 2.5 0 1 0 6 0 3 2.5 0 0 0-6 0zM11 8c5 0 9 2 11 6',
  },
  palmMute: {
    name: 'Palm mute',
    hint: 'Apagada con la palma sobre el puente',
    key: 'P',
    strings: true,
    icon: 'M3 18V6h3.5a3 3 0 0 1 0 6H3M13 18V6l4 6 4-6v12',
  },
  dead: {
    name: 'Nota muerta',
    hint: 'Solo el golpe, sin altura',
    key: 'X',
    strings: true,
    icon: 'M6 6l12 12M18 6 6 18',
  },
  ghost: {
    name: 'Nota fantasma',
    hint: 'Apenas se insinúa',
    key: 'O',
    icon: 'M7 4C3 8 3 16 7 20M17 4c4 4 4 12 0 16M10 12a2 2 0 1 0 4 0 2 2 0 0 0-4 0z',
  },
  staccato: {
    name: 'Staccato',
    hint: 'Corta y separada de la siguiente',
    icon: 'M8 9a4 3 0 1 0 8 0 4 3 0 0 0-8 0zM12 18h.01',
  },
  bend: {
    name: 'Bend',
    hint: 'Estira la cuerda hasta subir la nota',
    key: 'B',
    strings: true,
    icon: 'M4 19c9 0 12-4 12-14M12 9l4-4 4 4',
  },
  bendRelease: {
    name: 'Bend y soltar',
    hint: 'Estira la cuerda y la devuelve',
    strings: true,
    icon: 'M3 19c5 0 7-5 7-13M7 9l3-3 3 3M10 6c5 0 8 4 8 12M15 15l3 3 3-3',
  },
  prebend: {
    name: 'Pre-bend',
    hint: 'La cuerda ya está estirada al pulsarla',
    strings: true,
    icon: 'M12 20V5M8 9l4-4 4 4',
  },
  prebendRelease: {
    name: 'Pre-bend y soltar',
    hint: 'Pulsa con la cuerda estirada y la devuelve',
    strings: true,
    icon: 'M6 20V5M3 8l3-3 3 3M6 5c7 0 11 4 11 13M14 15l3 3 3-3',
  },
  grace: {
    name: 'Apoyatura',
    hint: 'Una nota breve justo antes del tiempo',
    key: 'G',
    icon: 'M4 17a2.5 2 0 1 0 5 0 2.5 2 0 0 0-5 0zM9 17V6l4 3M5 12l8-6M15 17a3 2.5 0 1 0 6 0 3 2.5 0 0 0-6 0zM21 17V4',
  },
  graceOnBeat: {
    name: 'Apoyatura en el pulso',
    hint: 'Una nota breve que empieza con el tiempo y retrasa la suya',
    icon: 'M4 17a2.5 2 0 1 0 5 0 2.5 2 0 0 0-5 0zM9 17V6l4 3M15 17a3 2.5 0 1 0 6 0 3 2.5 0 0 0-6 0zM21 17V4',
  },
  trill: {
    name: 'Trino de medio tono',
    hint: 'Alterna rápido con la nota de medio tono más arriba',
    icon: 'M3 6h6M6 3v9q0 3 3 2M12 14V8q1-2 3-1M2 20c2-3 3-3 5 0s3 3 5 0 3-3 5 0 3 3 5 0',
  },
  trillTone: {
    name: 'Trino de un tono',
    hint: 'Alterna rápido con la nota de un tono más arriba',
    icon: 'M3 6h6M6 3v9q0 3 3 2M12 14V8q1-2 3-1M18 4v6M15 7h6M2 20c2-3 3-3 5 0s3 3 5 0 3-3 5 0 3 3 5 0',
  },
  accent: { name: 'Acento', hint: 'Más fuerte que las demás', icon: 'M4 6l16 6-16 6' },
  heavyAccent: { name: 'Acento fuerte', hint: 'Mucho más fuerte', icon: 'M6 19 12 5l6 14' },
  tenuto: { name: 'Tenuto', hint: 'Sostenida en todo su valor', icon: 'M5 12h14' },
  natural: {
    name: 'Armónico natural',
    hint: 'Rozando la cuerda al aire sobre el traste 5, 7, 12 u otro que lo permita',
    strings: true,
    icon: 'M12 5l6 7-6 7-6-7z',
  },
  artificial: {
    name: 'Armónico artificial',
    hint: 'Una octava más arriba de la nota pisada',
    strings: true,
    icon: 'M10 7l5 5-5 5-5-5zM18 6v5M15.5 8.5h5',
  },
  pinch: {
    name: 'Armónico con púa',
    hint: 'Pinch harmonic: el pulgar roza la cuerda al pulsarla',
    strings: true,
    icon: 'M12 20C7 15 4 11 4 8c0-3 16-3 16 0 0 3-3 7-8 12z',
  },
  tapping: {
    name: 'Tapping',
    hint: 'Con un dedo de la mano derecha sobre el mástil',
    strings: true,
    icon: 'M5 6h14M12 6v13',
  },
  slap: {
    name: 'Slap',
    hint: 'Golpe con el pulgar',
    strings: true,
    icon: 'M12 3v12M7 10l5 5 5-5M4 20h16',
  },
  pop: {
    name: 'Pop',
    hint: 'Tirón con un dedo',
    strings: true,
    icon: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  },
  brushDown: {
    name: 'Rasgueo abajo',
    hint: 'De la cuerda más grave a la más aguda',
    strings: true,
    icon: 'M6 4v16M11 4v16M16 20V5M12.5 8.5 16 5l3.5 3.5',
  },
  brushUp: {
    name: 'Rasgueo arriba',
    hint: 'De la cuerda más aguda a la más grave',
    strings: true,
    icon: 'M6 4v16M11 4v16M16 4v15M12.5 15.5 16 19l3.5-3.5',
  },
} as const satisfies Record<string, Effect>;

export type EffectId = keyof typeof EFFECTS;

interface EffectGroup {
  name: string;
  effects: readonly EffectId[];
  /** Nombres cortos: caben los tres en una fila. */
  inRow?: true;
}
/** En las dos columnas del panel. */
export const EFFECT_GROUPS: readonly (readonly EffectGroup[])[] = [
  [
    {
      name: 'Unir y deslizar',
      effects: ['hammer', 'slide', 'shift', 'inBelow', 'inAbove', 'outDown', 'outUp'],
    },
    {
      name: 'Sonido',
      effects: ['vibrato', 'wideVibrato', 'letRing', 'palmMute', 'dead', 'ghost', 'staccato'],
    },
    { name: 'Mano derecha', effects: ['tapping', 'slap', 'pop', 'brushDown', 'brushUp'] },
    { name: 'Acento', effects: ['accent', 'heavyAccent', 'tenuto'], inRow: true },
  ],
  [
    { name: 'Bend', effects: ['bend', 'bendRelease', 'prebend', 'prebendRelease'] },
    { name: 'Adornos', effects: ['grace', 'graceOnBeat', 'trill', 'trillTone'] },
    { name: 'Armónicos', effects: ['natural', 'artificial', 'pinch'] },
  ],
];

const SHAPES: readonly string[] = ['bend', 'bendRelease', 'prebend', 'prebendRelease'];
export const isBendShape = (id: EffectId): id is BendShape => SHAPES.includes(id);
const GRACES: readonly string[] = ['grace', 'graceOnBeat'];
export const isGraceEffect = (id: EffectId): boolean => GRACES.includes(id);

/** Lo que tiene sentido en un tambor o un platillo. */
const ON_DRUMS: readonly string[] = ['ghost', 'accent', 'heavyAccent', 'grace', 'graceOnBeat'];
export const worksOnDrums = (id: EffectId): boolean => ON_DRUMS.includes(id);

export const needsStrings = (id: EffectId): boolean => 'strings' in EFFECTS[id];

/** De más suave a más fuerte, con el número de alphaTab. */
export const DYNAMICS = [
  [0, 'ppp'],
  [1, 'pp'],
  [2, 'p'],
  [3, 'mp'],
  [4, 'mf'],
  [5, 'f'],
  [6, 'ff'],
  [7, 'fff'],
] as const satisfies readonly (readonly [number, string])[];
export type Dynamic = (typeof DYNAMICS)[number][0];

/** Punto exacto de la cuerda donde suena un armónico natural, según el traste que se roza. */
const NODES: Record<number, number> = {
  2: 2.4,
  3: 3.2,
  4: 4,
  5: 5,
  7: 7,
  8: 8.2,
  9: 9,
  10: 9.6,
  12: 12,
  14: 14.7,
  15: 14.7,
  16: 16,
  17: 17,
  19: 19,
  21: 21.7,
  22: 21.7,
  24: 24,
};
/** `null` si en ese traste no hay. */
export const harmonicNode = (fret: number): number | null => NODES[fret] ?? null;
