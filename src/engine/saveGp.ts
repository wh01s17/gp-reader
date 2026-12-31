import * as alphaTab from '@coderline/alphatab';
import { asWritten } from './scoreView';

/** El formato guarda cada curva con estos puntos: origen, dos del medio y destino. */
const CURVE_POINTS = 4;

/** El archivo `.gp` de la canción, sin los ajustes de práctica. */
export function toGp(
  score: alphaTab.model.Score,
  settings: alphaTab.Settings,
): Uint8Array<ArrayBuffer> {
  return asWritten(
    score,
    () => new Uint8Array(new alphaTab.exporter.Gp7Exporter().export(score, settings)),
  );
}

/** Bends y palancas con más vueltas de las que caben en un `.gp`: es lo único que no se guarda igual. */
export function countLossyCurves(score: alphaTab.model.Score): number {
  let count = 0;
  for (const track of score.tracks)
    for (const staff of track.staves)
      for (const bar of staff.bars)
        for (const voice of bar.voices)
          for (const beat of voice.beats) {
            if ((beat.whammyBarPoints?.length ?? 0) > CURVE_POINTS) count++;
            for (const note of beat.notes)
              if ((note.bendPoints?.length ?? 0) > CURVE_POINTS) count++;
          }
  return count;
}
