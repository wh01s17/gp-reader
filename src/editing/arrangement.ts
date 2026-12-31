import type * as alphaTab from '@coderline/alphatab';

type Track = alphaTab.model.Track;

/** Cambiaron las pistas o su orden. Cada una conserva su número aunque se quite y vuelva. */
export interface Arrangement {
  before: number[];
  after: number[];
  /** Dónde quedó el cursor. */
  track: number;
}

const trackIds = new WeakMap<Track, number>();
let lastId = 0;
export function idOf(track: Track): number {
  const id = trackIds.get(track) ?? ++lastId;
  trackIds.set(track, id);
  return id;
}

/** Qué pista mirar después: la que llegó o, si no, la misma de antes. `null` si no cambiaron. */
export function nextTrack(before: Track[], after: Track[], at: number): number | null {
  if (after.length === before.length && after.every((track, i) => track === before[i])) return null;
  const arrived = after.findIndex((track) => !before.includes(track));
  if (arrived >= 0) return arrived;
  const held = before[at];
  const same = held ? after.indexOf(held) : -1;
  return same >= 0 ? same : at;
}
