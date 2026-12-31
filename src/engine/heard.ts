import type * as alphaTab from '@coderline/alphatab';
import type { HeardNotes } from '../domain/scaleFinder';
import type { BarRange } from '../domain/types';

const NONE: HeardNotes = { time: Array(12).fill(0), last: null };

/** Cuánto suena cada nota de la pista en esos compases, o en toda la canción. */
export function heardNotes(
  track: alphaTab.model.Track | undefined,
  range: BarRange | null,
): HeardNotes {
  if (!track || track.isPercussion) return NONE;
  const time: number[] = Array(12).fill(0);
  let end = -1;
  let lowest = Number.POSITIVE_INFINITY;
  const bars = track.staves.flatMap((staff) =>
    range ? staff.bars.slice(range.start, range.end + 1) : staff.bars,
  );
  for (const beat of bars.flatMap((bar) => bar.voices.flatMap((voice) => voice.beats)))
    for (const note of beat.notes) {
      if (note.isDead) continue;
      const midi = note.realValue;
      const pitch = ((midi % 12) + 12) % 12;
      time[pitch] = (time[pitch] ?? 0) + beat.playbackDuration;
      const at = beat.absolutePlaybackStart;
      if (at < end || (at === end && midi >= lowest)) continue;
      end = at;
      lowest = midi;
    }
  return { time, last: end < 0 ? null : ((lowest % 12) + 12) % 12 };
}
