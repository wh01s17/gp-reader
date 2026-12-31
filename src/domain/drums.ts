/** Un golpe de la batería. */
export interface DrumPiece {
  /** Número General MIDI, que también es el del golpe en la batería común de alphaTab. */
  midi: number;
  name: string;
  /** Línea del pentagrama donde se escribe: 0 es la de arriba y crece hacia abajo. */
  line: number;
  /** La tecla que lo escribe. */
  key?: string;
}

const piece = (midi: number, name: string, line: number, key?: string): DrumPiece => ({
  midi,
  name,
  line,
  ...(key && { key }),
});

/** Como se ve sentado frente a ella: los platillos atrás, los tambores y el bombo adelante. */
export const DRUM_ROWS: readonly (readonly DrumPiece[])[] = [
  [
    piece(46, 'Charles abierto', -1, '4'),
    piece(42, 'Charles cerrado', -1, '3'),
    piece(49, 'Crash', -2, '6'),
    piece(55, 'Splash', -2),
    piece(52, 'China', -3),
    piece(51, 'Ride', 0, '5'),
    piece(53, 'Campana del ride', 0),
  ],
  [
    piece(44, 'Charles con el pie', 9),
    piece(36, 'Bombo', 7, '1'),
    piece(38, 'Caja', 3, '2'),
    piece(37, 'Aro', 3, '0'),
    piece(48, 'Tom agudo', 2, '7'),
    piece(47, 'Tom medio', 4, '8'),
    piece(45, 'Tom grave', 5),
    piece(43, 'Tom de piso', 6, '9'),
  ],
];

/** El primero de cada línea es el que se escribe con un clic ahí. */
const PIECES = [36, 38, 42, 46, 51, 49, 48, 47, 45, 43, 44, 37, 53, 55, 52].flatMap(
  (midi) => DRUM_ROWS.flat().find((each) => each.midi === midi) ?? [],
);

/** Otros golpes que son del mismo tambor o platillo: un archivo puede usar cualquiera. */
const SAME: Record<number, number> = { 35: 36, 40: 38, 50: 48, 41: 43, 57: 49, 59: 51 };

/** Los que no son de una batería, pero pueden venir en un archivo. */
const OTHERS: Record<number, string> = {
  39: 'Palmas',
  54: 'Pandereta',
  56: 'Cencerro',
  58: 'Vibraslap',
  60: 'Bongó agudo',
  61: 'Bongó grave',
  62: 'Conga apagada',
  63: 'Conga aguda',
  64: 'Conga grave',
  65: 'Timbal agudo',
  66: 'Timbal grave',
  67: 'Agogó agudo',
  68: 'Agogó grave',
  69: 'Cabasa',
  70: 'Maracas',
  71: 'Silbato corto',
  72: 'Silbato largo',
  73: 'Güiro corto',
  74: 'Güiro largo',
  75: 'Claves',
  76: 'Caja china aguda',
  77: 'Caja china grave',
  78: 'Cuica apagada',
  79: 'Cuica abierta',
  80: 'Triángulo apagado',
  81: 'Triángulo',
  82: 'Shaker',
  85: 'Castañuelas',
  86: 'Surdo apagado',
  87: 'Surdo',
};

/** La almohadilla donde se ve ese golpe. */
export const padOf = (midi: number): number => SAME[midi] ?? midi;

const pieceOf = (midi: number) => PIECES.find((each) => each.midi === padOf(midi));
export const drumName = (midi: number): string =>
  pieceOf(midi)?.name ?? OTHERS[midi] ?? `Golpe ${midi}`;

export const drumAtLine = (line: number): DrumPiece | undefined =>
  PIECES.find((each) => each.line === line);
export const drumForKey = (key: string): DrumPiece | undefined =>
  PIECES.find((each) => each.key === key);

/** Las almohadillas para esa pista: las de siempre y las que use de más. */
export function drumPads(used: readonly number[]): DrumPiece[][] {
  const extra = used
    .filter((midi) => !pieceOf(midi))
    .map((midi) => piece(midi, drumName(midi), Number.NaN));
  return [...DRUM_ROWS.map((row) => [...row]), ...(extra.length ? [extra] : [])];
}

/** De arriba abajo en el pentagrama, para cambiar un golpe por el de al lado. */
const BY_LINE = DRUM_ROWS.flat().toSorted((a, b) => a.line - b.line);

/** El siguiente hacia abajo (1) o hacia arriba (-1). `null` en los bordes. */
export function drumBeside(midi: number, direction: 1 | -1): DrumPiece | null {
  const index = BY_LINE.findIndex((each) => each.midi === padOf(midi));
  return index < 0 ? null : (BY_LINE[index + direction] ?? null);
}

/** La próxima línea donde hay algo que tocar. `null` si no quedan. */
export function drumLineBeside(line: number, direction: 1 | -1): number | null {
  const lines = BY_LINE.map((each) => each.line);
  const next =
    direction > 0 ? lines.find((each) => each > line) : lines.findLast((each) => each < line);
  return next ?? null;
}

const HIHAT = [42, 46];
const SNARE = [38, 37];
/** Si dos golpes no pueden ir juntos: son dos maneras de tocar lo mismo. */
export const isSameDrum = (a: number, b: number): boolean => {
  const [one, other] = [padOf(a), padOf(b)];
  return one === other || [HIHAT, SNARE].some((pair) => pair.includes(one) && pair.includes(other));
};
