/** Tipografía de claves, notas y silencios. */
export const MUSIC_FONTS = ['bravura', 'leland', 'petaluma', 'musejazz'] as const;
export type MusicFont = (typeof MUSIC_FONTS)[number];

/** Números de la tablatura. */
export const TAB_DIGITS = ['plain', 'bold', 'serif', 'hand'] as const;
export type TabDigits = (typeof TAB_DIGITS)[number];

/** Plicas bajo la tablatura. `auto`: lo que diga el archivo; si no dice, solo sin partitura encima. */
export const TAB_RHYTHMS = ['auto', 'none', 'beams', 'flags'] as const;
export type TabRhythm = (typeof TAB_RHYTHMS)[number];

export const NOTE_SPACINGS = ['tight', 'normal', 'wide'] as const;
export type NoteSpacing = (typeof NOTE_SPACINGS)[number];

/** Cómo se dibuja la hoja. Los colores van con el tema. */
export interface SheetStyle {
  musicFont: MusicFont;
  tabDigits: TabDigits;
  tabRhythm: TabRhythm;
  noteSpacing: NoteSpacing;
}

export const SHEET_STYLE_KEYS = [
  'musicFont',
  'tabDigits',
  'tabRhythm',
  'noteSpacing',
] as const satisfies readonly (keyof SheetStyle)[];

/** `family`: la declara `src/ui/sheetFonts.css`. `handwritten`: sus textos también van a mano. */
export const MUSIC_FONT_INFO: Record<
  MusicFont,
  { name: string; family: string; handwritten: boolean }
> = {
  bravura: { name: 'Bravura', family: 'Sheet Bravura', handwritten: false },
  leland: { name: 'Leland', family: 'Sheet Leland', handwritten: false },
  petaluma: { name: 'Petaluma', family: 'Sheet Petaluma', handwritten: true },
  musejazz: { name: 'MuseJazz', family: 'Sheet MuseJazz', handwritten: true },
};

export const HAND_FAMILY = 'Sheet Hand';

/** `size`: cada letra necesita el suyo para que los números se vean igual de altos. */
export const TAB_DIGIT_INFO: Record<
  TabDigits,
  { name: string; family: string; size: number; bold: boolean }
> = {
  plain: { name: 'Normales', family: 'Arial, sans-serif', size: 14, bold: false },
  bold: { name: 'Gruesos', family: 'Arial, sans-serif', size: 14, bold: true },
  serif: { name: 'Con serifa', family: 'Georgia, serif', size: 15, bold: false },
  hand: { name: 'A mano', family: `"${HAND_FAMILY}", Arial, sans-serif`, size: 15, bold: false },
};

/** Cuánto se separan las notas, sobre lo normal. */
export const SPACING_FORCE: Record<NoteSpacing, number> = { tight: 0.7, normal: 1, wide: 1.5 };

/** Letras que el navegador tiene que cargar antes de dibujar con este estilo. */
export function fontsOf(style: SheetStyle): string[] {
  const { family, handwritten } = MUSIC_FONT_INFO[style.musicFont];
  return handwritten || style.tabDigits === 'hand' ? [family, HAND_FAMILY] : [family];
}
