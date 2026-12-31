import * as alphaTab from '@coderline/alphatab';
import type { Recording, SyncPoint } from '../domain/recording';

const { BackingTrack } = alphaTab.model;
type Score = alphaTab.model.Score;
type BackingTrackOf = Score['backingTrack'];
interface Own {
  backingTrack: BackingTrackOf;
  points: SyncPoint[];
}

/** Lo que trae el archivo, mientras suena otra grabación. */
const written = new WeakMap<Score, Own>();

export const syncPointsOf = (score: Score): SyncPoint[] =>
  score.exportFlatSyncPoints().map((point) => ({
    bar: point.barIndex,
    pass: point.barOccurence,
    at: point.barPosition,
    ms: Math.round(point.millisecondOffset),
  }));

const place = (score: Score, points: readonly SyncPoint[]) =>
  score.applyFlatSyncPoints(
    points.map(({ bar, pass, at, ms }) => ({
      barIndex: bar,
      barOccurence: pass,
      barPosition: at,
      millisecondOffset: ms,
    })),
  );

const audioOf = (track: BackingTrackOf) => track?.rawAudioFile ?? new Uint8Array();

/** La que viene dentro del archivo, como en los de Guitar Pro 8. */
export function ownRecording(score: Score): Recording | null {
  const own = written.get(score) ?? {
    backingTrack: score.backingTrack,
    points: syncPointsOf(score),
  };
  const bytes = audioOf(own.backingTrack);
  return bytes.length ? { name: 'Del archivo', bytes: bytes.slice(), points: own.points } : null;
}

/** Pone una grabación, o repone lo que traía el archivo. */
export function attachRecording(score: Score, recording: Recording | null): void {
  const own = written.get(score) ?? {
    backingTrack: score.backingTrack,
    points: syncPointsOf(score),
  };
  if (!recording) {
    score.backingTrack = own.backingTrack;
    place(score, own.points);
    written.delete(score);
    return;
  }
  written.set(score, own);
  score.backingTrack = withAudio(recording.bytes);
  place(score, recording.points);
}

function withAudio(bytes: Uint8Array): InstanceType<typeof BackingTrack> {
  const track = new BackingTrack();
  track.rawAudioFile = bytes;
  return track;
}

/**
 * Sin la grabación que puso quien practica: es suya y pesa. `draft` deja las marcas, que al editar se mueven con sus
 * compases.
 */
export function withoutRecording<T>(score: Score, draft: boolean, work: () => T): T {
  const own = written.get(score);
  if (!own) return work();
  const { backingTrack } = score;
  const points = syncPointsOf(score);
  const audio = audioOf(own.backingTrack);
  // Si es la del archivo, sus marcas de ahora son las buenas.
  const keepPoints = draft || audio.length === audioOf(backingTrack).length;
  // Las marcas se guardan desde la primera, y cuánto tarda en llegar va con la grabación, aunque esté vacía.
  score.backingTrack = draft && !audio.length ? withAudio(audio) : own.backingTrack;
  if (!keepPoints) place(score, own.points);
  try {
    return work();
  } finally {
    score.backingTrack = backingTrack;
    if (!keepPoints) place(score, points);
  }
}
