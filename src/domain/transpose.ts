import type { ActiveNote, InstrumentView, TrackMix, TrackView } from './types';

/** Una octava hacia cada lado, tanto para la canción como para cada pista. */
export const MAX_TRANSPOSE = 12;

export const clampTranspose = (semitones: unknown): number =>
  typeof semitones === 'number' && Number.isFinite(semitones)
    ? Math.round(Math.min(MAX_TRANSPOSE, Math.max(-MAX_TRANSPOSE, semitones)))
    : 0;

/** «+2», «−3» o «0». */
export const transposeText = (semitones: number): string =>
  semitones > 0 ? `+${semitones}` : semitones < 0 ? `−${-semitones}` : '0';

/** Lo que se corre una pista en total. La batería no tiene tono: cada altura es otro golpe. */
export const totalTranspose = (
  track: TrackView | undefined,
  mix: TrackMix | undefined,
  song: number,
): number => (!track || track.kind === 'percussion' ? 0 : song + (mix?.transpose ?? 0));

/** Las mismas posiciones con la altura que se oye. */
export function heardView(view: InstrumentView, semitones: number): InstrumentView {
  if (!semitones) return view;
  const shift = (notes: ActiveNote[]) =>
    notes.map((note) => ({ ...note, midi: note.midi + semitones }));
  return {
    current: shift(view.current),
    struck: shift(view.struck),
    next: shift(view.next),
    bar: shift(view.bar),
  };
}

export function heardTrack(track: TrackView, semitones: number): TrackView {
  if (!semitones) return track;
  const { range, tuning } = track;
  return {
    ...track,
    tuning: tuning.map((string) => string + semitones),
    range: range && { low: range.low + semitones, high: range.high + semitones },
  };
}
