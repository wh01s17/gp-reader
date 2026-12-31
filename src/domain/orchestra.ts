/** Cómo se ordenan y agrupan los instrumentos en una partitura de orquesta, de arriba abajo. */
const SECTIONS = [
  { name: 'woodwinds', programs: [72, 73, 74, 75, 76, 77, 78, 79, 68, 69, 71, 64, 65, 66, 67, 70] },
  { name: 'brass', programs: [60, 56, 59, 61, 62, 63, 57, 58] },
  { name: 'percussion', programs: [47, 9, 10, 11, 12, 13, 14, 8] },
  { name: 'keys', programs: [46, 0, 1, 2, 3, 4, 5, 6, 7, 15, 16, 17, 18, 19, 20, 21, 22, 23] },
  { name: 'voices', programs: [52, 53, 54, 85, 91] },
  { name: 'guitars', programs: [24, 25, 26, 27, 28, 29, 30, 31, 104, 105, 106, 107] },
  { name: 'basses', programs: [32, 33, 34, 35, 36, 37, 38, 39] },
  { name: 'strings', programs: [40, 110, 41, 42, 43, 44, 45, 48, 49, 50, 51] },
] as const;

export type Section = (typeof SECTIONS)[number]['name'];

/** La familia de un instrumento General MIDI. `null` si en una orquesta no va con nadie. */
export const sectionOf = (program: number): Section | null =>
  SECTIONS.find(({ programs }) => (programs as readonly number[]).includes(program))?.name ?? null;

const SHORT_NAME = 10;

/** Para el margen de la hoja: «Violonchelo 2» queda en «Violonc. 2». */
export function abbreviate(name: string): string {
  if (name.length <= SHORT_NAME) return name;
  const words = name.split(/\s+/).filter((word) => !/^(de|del|con|la|el|the|of)$/i.test(word));
  const room = words.length > 1 ? 4 : 7;
  return words
    .slice(0, 3)
    .map((word) => (word.length > room + 1 ? `${word.slice(0, room)}.` : word))
    .join(' ');
}

const ORDER: readonly number[] = SECTIONS.flatMap(({ programs }) => [...programs]);
/** Un sintetizador o un efecto: sobre las cuerdas, donde van los invitados. */
const GUEST = ORDER.indexOf(40) - 0.5;

/** Lugar de un instrumento en la partitura: menor es más arriba. */
export function scoreRank(program: number): number {
  const place = ORDER.indexOf(program);
  return place < 0 ? GUEST : place;
}
