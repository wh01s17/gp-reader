import type * as alphaTab from '@coderline/alphatab';

/** Colores de la hoja. Deben seguir a los tokens de src/app/theme.css. */
export const SHEET_COLORS = {
  mainGlyphColor: '#c0caf5',
  secondaryGlyphColor: '#c0caf599',
  scoreInfoColor: '#c0caf5',
  // También pinta la marca de alphaTab, que debe leerse bien.
  staffLineColor: '#737aa2',
  barSeparatorColor: '#737aa2',
  barNumberColor: '#a9b1d6',
} satisfies Partial<Record<keyof alphaTab.RenderingResources, string>>;
