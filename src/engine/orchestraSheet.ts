import * as alphaTab from '@coderline/alphatab';
import { abbreviate, type Section, sectionOf } from '../domain/orchestra';

type Score = alphaTab.model.Score;
const {
  BracketExtendMode,
  TrackNameMode,
  TrackNameOrientation,
  TrackNamePolicy,
  TrackStyle,
  TrackSubElement,
} = alphaTab.model;

/** alphaTab une con una llave las pistas seguidas del mismo instrumento: a cada familia, uno. */
const SECTION_PROGRAM: Record<Section, number> = {
  woodwinds: 73,
  brass: 56,
  percussion: 47,
  keys: 0,
  voices: 52,
  guitars: 24,
  basses: 32,
  strings: 48,
};
/** Uno que no es de ninguna familia, para la batería: su número de instrumento no dice nada. */
const NO_SECTION = 127;

/** Los nombres en el margen, una llave por familia y las barras de compás de arriba abajo. */
function dress(score: Score, color: alphaTab.model.Color | null): void {
  Object.assign(score.stylesheet, {
    singleTrackTrackNamePolicy: TrackNamePolicy.AllSystems,
    multiTrackTrackNamePolicy: TrackNamePolicy.AllSystems,
    bracketExtendMode: BracketExtendMode.GroupSimilarInstruments,
    extendBarLines: true,
    hideEmptyStaves: false,
    firstSystemTrackNameMode: TrackNameMode.FullName,
    otherSystemsTrackNameMode: TrackNameMode.ShortName,
    firstSystemTrackNameOrientation: TrackNameOrientation.Horizontal,
    otherSystemsTrackNameOrientation: TrackNameOrientation.Horizontal,
  });
  for (const track of score.tracks) {
    const { playbackInfo, isPercussion, name, shortName } = track;
    const section = isPercussion ? null : sectionOf(playbackInfo.program);
    if (section) playbackInfo.program = SECTION_PROGRAM[section];
    else if (isPercussion) playbackInfo.program = NO_SECTION;
    // Sin estilo, el nombre sale del color de lo último que se dibujó.
    track.style = new TrackStyle();
    track.style.colors.set(TrackSubElement.TrackName, color);
    // Sin abreviatura propia, alphaTab corta el nombre a la mitad de una palabra.
    if (!shortName || name.startsWith(shortName)) track.shortName = abbreviate(name);
  }
}

/**
 * Hace algo con la canción vestida para la hoja: con `orchestra`, como partitura de orquesta. Son cosas del
 * dibujo y no deben llegar al archivo guardado ni al sonido, así que después todo vuelve a su lugar. Sirve
 * porque alphaTab copia la canción al dibujarla.
 */
export function dressed<T>(
  score: Score,
  orchestra: boolean,
  color: alphaTab.model.Color | null,
  work: () => T,
): T {
  const stylesheet = { ...score.stylesheet };
  const tracks = score.tracks.map((track) => {
    const { shortName, style, playbackInfo } = track;
    return { track, shortName, style, program: playbackInfo.program };
  });
  try {
    if (orchestra) dress(score, color);
    else {
      score.stylesheet.singleTrackTrackNamePolicy = TrackNamePolicy.Hidden;
      score.stylesheet.multiTrackTrackNamePolicy = TrackNamePolicy.Hidden;
    }
    return work();
  } finally {
    Object.assign(score.stylesheet, stylesheet);
    for (const { track, shortName, style, program } of tracks) {
      Object.assign(track, { shortName, style });
      track.playbackInfo.program = program;
    }
  }
}

/** Una copia vestida, para quien dibuja más tarde: la ventana de impresión. */
export function dressedCopy(score: Score, settings: alphaTab.Settings): Score {
  const { JsonConverter } = alphaTab.model;
  const copy = JsonConverter.jsObjectToScore(JsonConverter.scoreToJsObject(score), settings);
  dress(copy, null);
  return copy;
}
