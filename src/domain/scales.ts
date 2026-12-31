/** Semitonos desde la tónica. */
export const SCALES = {
  root: { name: 'Solo la tónica', steps: [0] },
  major: { name: 'Mayor', steps: [0, 2, 4, 5, 7, 9, 11] },
  minor: { name: 'Menor natural', steps: [0, 2, 3, 5, 7, 8, 10] },
  'pentatonic-minor': { name: 'Pentatónica menor', steps: [0, 3, 5, 7, 10] },
  'pentatonic-major': { name: 'Pentatónica mayor', steps: [0, 2, 4, 7, 9] },
  blues: { name: 'Blues', steps: [0, 3, 5, 6, 7, 10] },
  'harmonic-minor': { name: 'Menor armónica', steps: [0, 2, 3, 5, 7, 8, 11] },
  'melodic-minor': { name: 'Menor melódica', steps: [0, 2, 3, 5, 7, 9, 11] },
  dorian: { name: 'Dórica', steps: [0, 2, 3, 5, 7, 9, 10] },
  phrygian: { name: 'Frigia', steps: [0, 1, 3, 5, 7, 8, 10] },
  'phrygian-dominant': { name: 'Frigia dominante', steps: [0, 1, 4, 5, 7, 8, 10] },
  lydian: { name: 'Lidia', steps: [0, 2, 4, 6, 7, 9, 11] },
  mixolydian: { name: 'Mixolidia', steps: [0, 2, 4, 5, 7, 9, 10] },
  locrian: { name: 'Locria', steps: [0, 1, 3, 5, 6, 8, 10] },
  'whole-tone': { name: 'De tonos enteros', steps: [0, 2, 4, 6, 8, 10] },
  diminished: { name: 'Disminuida', steps: [0, 2, 3, 5, 6, 8, 9, 11] },
} as const satisfies Record<string, { name: string; steps: readonly number[] }>;

export type ScaleId = keyof typeof SCALES;
export const SCALE_IDS = Object.keys(SCALES) as ScaleId[];

export interface ScaleChoice {
  /** De 0, Do, a 11, Si. */
  root: number;
  id: ScaleId;
}

/** Semitonos de una nota sobre la tónica, sin contar octavas. */
export const degreeOf = (midi: number, root: number): number => (((midi - root) % 12) + 12) % 12;

export const inScale = (midi: number, { root, id }: ScaleChoice): boolean =>
  (SCALES[id].steps as readonly number[]).includes(degreeOf(midi, root));

const INTERVALS = [
  ['1', 'tónica'],
  ['♭2', 'segunda menor'],
  ['2', 'segunda mayor'],
  ['♭3', 'tercera menor'],
  ['3', 'tercera mayor'],
  ['4', 'cuarta justa'],
  ['♭5', 'quinta disminuida'],
  ['5', 'quinta justa'],
  ['♭6', 'sexta menor'],
  ['6', 'sexta mayor'],
  ['♭7', 'séptima menor'],
  ['7', 'séptima mayor'],
] as const;

export const intervalLabel = (midi: number, root: number): string =>
  INTERVALS[degreeOf(midi, root)]?.[0] ?? '';
export const intervalName = (midi: number, root: number): string =>
  INTERVALS[degreeOf(midi, root)]?.[1] ?? '';

/** Lo guardado puede venir dañado o de otra versión. */
export function readScale(raw: unknown): ScaleChoice | null {
  const { root, id } = (raw ?? {}) as Partial<ScaleChoice>;
  if (!Number.isInteger(root) || root === undefined || root < 0 || root > 11) return null;
  return id && Object.hasOwn(SCALES, id) ? { root, id } : null;
}
