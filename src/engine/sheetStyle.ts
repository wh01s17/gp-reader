import * as alphaTab from '@coderline/alphatab';
import {
  fontsOf,
  HAND_FAMILY,
  MUSIC_FONT_INFO,
  type MusicFont,
  type SheetStyle,
  SPACING_FORCE,
  TAB_DIGIT_INFO,
  type TabRhythm,
} from '../domain/sheetStyle';

const { EngravingSettings, RenderingResources } = alphaTab;
const { Font, FontStyle, FontWeight } = alphaTab.model;

type Metadata = typeof EngravingSettings.bravuraMetadata;

/** Medidas de cada símbolo. `tools/music-fonts.mjs` las recorta de las que publica cada tipografía. */
const METADATA: Record<Exclude<MusicFont, 'bravura'>, () => Promise<{ default: unknown }>> = {
  leland: () => import('./fonts/leland.json'),
  petaluma: () => import('./fonts/petaluma.json'),
  musejazz: () => import('./fonts/musejazz.json'),
};

const RHYTHMS: Record<TabRhythm, alphaTab.TabRhythmMode> = {
  auto: alphaTab.TabRhythmMode.Automatic,
  none: alphaTab.TabRhythmMode.Hidden,
  beams: alphaTab.TabRhythmMode.ShowWithBars,
  flags: alphaTab.TabRhythmMode.ShowWithBeams,
};

async function metadataOf(font: MusicFont): Promise<Metadata> {
  const bravura = EngravingSettings.bravuraMetadata;
  if (font === 'bravura') return bravura;
  const own = (await METADATA[font]()).default as Metadata;
  // Lo que la tipografía no trae se dibuja con Bravura, así que también se mide con ella.
  return {
    engravingDefaults: own.engravingDefaults,
    glyphBBoxes: { ...bravura.glyphBBoxes, ...own.glyphBBoxes },
    glyphsWithAnchors: { ...bravura.glyphsWithAnchors, ...own.glyphsWithAnchors },
  };
}

/** Los instrumentos en el margen: con la letra de la aplicación se leen mejor que con la cursiva de alphaTab. */
const NAME_FONT = new Font('"Sofia Sans Semi Condensed Variable", sans-serif', 16);

/** Lista para `font-family` del texto con símbolos. */
export const musicFamily = (font: MusicFont) => `"${MUSIC_FONT_INFO[font].family}", alphaTab`;

/** Carga lo que el estilo necesita y devuelve cómo aplicarlo, para no dibujar a medias. */
export async function prepareStyle(
  style: SheetStyle,
): Promise<(settings: alphaTab.Settings) => void> {
  const [metadata] = await Promise.all([
    metadataOf(style.musicFont),
    ...fontsOf(style).map((family) => document.fonts.load(`16px "${family}"`)),
  ]);
  const digits = TAB_DIGIT_INFO[style.tabDigits];
  const weight = digits.bold ? FontWeight.Bold : FontWeight.Regular;
  const { handwritten } = MUSIC_FONT_INFO[style.musicFont];

  return ({ display, notation }) => {
    const { resources } = display;
    resources.engravingSettings.fillFromSmufl(metadata);
    resources.tablatureFont = new Font(digits.family, digits.size, FontStyle.Plain, weight);
    resources.graceFont = new Font(digits.family, digits.size - 2, FontStyle.Plain, weight);
    for (const [element, normal] of RenderingResources.defaultFonts) {
      const font = element === alphaTab.NotationElement.TrackNames ? NAME_FONT : normal;
      // Los números de compás van pegados al borde: a mano quedan cortados.
      const byHand = handwritten && element !== alphaTab.NotationElement.BarNumber;
      resources.elementFonts.set(
        element,
        byHand ? new Font(`"${HAND_FAMILY}", ${font.family}`, font.size + 1) : font,
      );
    }
    notation.rhythmMode = RHYTHMS[style.tabRhythm];
    display.stretchForce = SPACING_FORCE[style.noteSpacing];
  };
}
