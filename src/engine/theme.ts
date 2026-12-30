import type * as alphaTab from '@coderline/alphatab';

/** Colores de la hoja. Deben seguir a los tokens de src/app/theme.css. */
export const SHEET_COLORS = {
  mainGlyphColor: '#ece7dc',
  secondaryGlyphColor: '#ece7dc80',
  scoreInfoColor: '#ece7dc',
  staffLineColor: '#4a4f58',
  barSeparatorColor: '#6b7078',
  barNumberColor: '#e2a94f',
} satisfies Partial<Record<keyof alphaTab.RenderingResources, string>>;
