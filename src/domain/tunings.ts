export interface TuningPreset {
  name: string;
  /** De la cuerda más aguda a la más grave, como `TrackView.tuning`. */
  strings: number[];
}

const preset = (name: string, ...strings: number[]): TuningPreset => ({ name, strings });
/** Por instrumento, para elegir la de una canción. */
export const TUNING_GROUPS: readonly { name: string; presets: readonly TuningPreset[] }[] = [
  {
    name: 'Guitarra',
    presets: [
      preset('Estándar', 64, 59, 55, 50, 45, 40),
      preset('Medio tono abajo', 63, 58, 54, 49, 44, 39),
      preset('Un tono abajo', 62, 57, 53, 48, 43, 38),
      preset('Drop D', 64, 59, 55, 50, 45, 38),
      preset('Drop C#', 63, 58, 54, 49, 44, 37),
      preset('Drop C', 62, 57, 53, 48, 43, 36),
      preset('Doble drop D', 62, 59, 55, 50, 45, 38),
      preset('DADGAD', 62, 57, 55, 50, 45, 38),
      preset('Sol abierto', 62, 59, 55, 50, 43, 38),
      preset('Re abierto', 62, 57, 54, 50, 45, 38),
      preset('Mi abierto', 64, 59, 56, 52, 47, 40),
      preset('La abierto', 64, 61, 57, 52, 45, 40),
      preset('Do abierto', 64, 60, 55, 48, 43, 36),
    ],
  },
  {
    name: 'Guitarra de 7 cuerdas',
    presets: [
      preset('Estándar', 64, 59, 55, 50, 45, 40, 35),
      preset('Medio tono abajo', 63, 58, 54, 49, 44, 39, 34),
      preset('Drop A', 64, 59, 55, 50, 45, 40, 33),
    ],
  },
  {
    name: 'Guitarra de 8 cuerdas',
    presets: [preset('Estándar', 64, 59, 55, 50, 45, 40, 35, 30)],
  },
  {
    name: 'Bajo',
    presets: [
      preset('Estándar', 43, 38, 33, 28),
      preset('Medio tono abajo', 42, 37, 32, 27),
      preset('Un tono abajo', 41, 36, 31, 26),
      preset('Drop D', 43, 38, 33, 26),
      preset('Drop C', 41, 36, 31, 24),
    ],
  },
  {
    name: 'Bajo de 5 cuerdas',
    presets: [
      preset('Estándar', 43, 38, 33, 28, 23),
      preset('Medio tono abajo', 42, 37, 32, 27, 22),
    ],
  },
  {
    name: 'Bajo de 6 cuerdas',
    presets: [preset('Estándar', 48, 43, 38, 33, 28, 23)],
  },
  {
    name: 'Ukelele',
    presets: [preset('Estándar', 69, 64, 60, 67)],
  },
  {
    name: 'Charango',
    presets: [preset('Estándar', 76, 69, 76, 72, 67)],
  },
  {
    name: 'Mandolina',
    presets: [preset('Estándar', 76, 69, 62, 55)],
  },
  {
    name: 'Banjo',
    presets: [preset('Estándar', 62, 59, 55, 50, 67)],
  },
];
const PRESETS = TUNING_GROUPS.flatMap(({ presets }) => presets);

/** Una quinta: más lejos ya es otro instrumento, como un ukelele frente a un bajo. */
const REACH = 7;
export const presetsFor = (written: number[]): TuningPreset[] =>
  PRESETS.filter(
    ({ strings }) =>
      strings.length === written.length &&
      strings.every((midi, i) => Math.abs(midi - (written[i] ?? 0)) <= REACH),
  );

export const sameTuning = (a: number[], b: number[]) =>
  a.length === b.length && a.every((midi, i) => midi === b[i]);

/** Cuánto puede alejarse una cuerda de la del archivo. */
export const MAX_RETUNE = 12;

/** La afinación pedida, o `null` si es la del archivo o no sirve para esta pista. */
export function tuningChange(written: number[], wanted: number[] | null): number[] | null {
  if (!wanted || wanted.length !== written.length || sameTuning(written, wanted)) return null;
  return wanted.map((midi, i) => {
    const from = written[i] ?? midi;
    return Math.min(from + MAX_RETUNE, Math.max(from - MAX_RETUNE, midi));
  });
}
