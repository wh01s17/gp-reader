import type * as alphaTab from '@coderline/alphatab';
import type { LoopRange } from '../domain/types';

type Span = { start: number; end: number };

export function beatLoop(
  cache: alphaTab.AlphaTabApi['tickCache'],
  from: alphaTab.model.Beat,
  to: alphaTab.model.Beat,
): LoopRange {
  const bounds = (beat: alphaTab.model.Beat) => {
    const span = cache?.getRelativeBeatPlaybackRange(beat);
    return {
      bar: beat.voice.bar.index,
      start: span?.startTick ?? beat.playbackStart,
      end: span?.endTick ?? beat.playbackStart + beat.playbackDuration,
    };
  };
  const a = bounds(from);
  const b = bounds(to);
  const [first, last] = a.bar <= b.bar ? [a, b] : [b, a];
  const same = first.bar === last.bar;
  return {
    start: first.bar,
    end: last.bar,
    offsets: {
      start: same ? Math.min(a.start, b.start) : first.start,
      end: same ? Math.max(a.end, b.end) : last.end,
    },
  };
}

export function loopTicks(
  { offsets }: LoopRange,
  first: Span | null,
  last: Span | null,
): Span | null {
  if (!first || !last) return null;
  // Una edición puede acortar el compás desde que se guardó el bucle.
  if (offsets && Number.isFinite(offsets.start) && Number.isFinite(offsets.end)) {
    const start = first.start + Math.max(0, offsets.start);
    const end = Math.min(last.end, last.start + offsets.end);
    if (start < first.end && end > last.start && start < end) return { start, end };
  }
  return { start: first.start, end: last.end };
}
