import * as alphaTab from '@coderline/alphatab';
import type { Theme } from '../domain/themes';

/** Pinta la hoja con los colores del tema. */
export function colorSheet(resources: alphaTab.RenderingResources, theme: Theme): void {
  const colors = {
    mainGlyphColor: theme.text,
    secondaryGlyphColor: `${theme.text}99`,
    scoreInfoColor: theme.text,
    // También pinta la marca de alphaTab, que debe leerse bien.
    staffLineColor: theme.line,
    barSeparatorColor: theme.line,
    barNumberColor: theme.textDim,
  };
  for (const [name, hex] of Object.entries(colors)) {
    const color = alphaTab.model.Color.fromJson(hex);
    if (color) resources[name as keyof typeof colors] = color;
  }
}
