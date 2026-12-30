import type * as alphaTab from '@coderline/alphatab';
import { MIN_FRETS } from '../domain/fretboard';
import { instrumentName } from '../domain/instruments';
import type { ScoreInfo, Section, TrackKind, TrackView } from '../domain/types';
import type { Notation } from '../domain/view';

type Track = alphaTab.model.Track;

function kindOf(track: Track): TrackKind {
  // La percusión también trae seis "cuerdas" en cero: se decide antes que isStringed.
  if (track.isPercussion) return 'percussion';
  return track.staves.some((staff) => staff.isStringed) ? 'stringed' : 'pitched';
}

function channelsOf(track: Track): number[] {
  return [track.playbackInfo.primaryChannel, track.playbackInfo.secondaryChannel];
}

/** Hasta qué traste y entre qué notas se mueve la pista, y cuánto toca en cada compás. */
function extentOf(track: Track): Pick<TrackView, 'fretCount' | 'range' | 'notesPerBar'> {
  const notesPerBar: number[] = [];
  let fretCount = MIN_FRETS;
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const staff of track.staves)
    for (const bar of staff.bars)
      for (const voice of bar.voices)
        for (const beat of voice.beats)
          for (const note of beat.notes) {
            notesPerBar[bar.index] = (notesPerBar[bar.index] ?? 0) + 1;
            if (note.isStringed) fretCount = Math.max(fretCount, note.fret + staff.capo);
            low = Math.min(low, note.realValue);
            high = Math.max(high, note.realValue);
          }
  const bars = track.staves[0]?.bars.length ?? 0;
  return {
    fretCount,
    range: low <= high ? { low, high } : null,
    notesPerBar: Array.from({ length: bars }, (_, i) => notesPerBar[i] ?? 0),
  };
}

/** Copias planas: el Score nunca sale del motor. */
export function describeTracks(score: alphaTab.model.Score): TrackView[] {
  return score.tracks.map((track) => {
    const kind = kindOf(track);
    const staff = track.staves[0];
    const channels = channelsOf(track);
    return {
      index: track.index,
      name: track.name.trim() || `Pista ${track.index + 1}`,
      kind,
      instrument: kind === 'percussion' ? 'Batería' : instrumentName(track.playbackInfo.program),
      ...extentOf(track),
      tuning: kind === 'stringed' && staff ? [...staff.tuning] : [],
      capo: staff?.capo ?? 0,
      balance: track.playbackInfo.balance / 16,
      sharesChannelWith: score.tracks
        .filter((other) => other !== track && channelsOf(other).some((c) => channels.includes(c)))
        .map((other) => other.index),
    };
  });
}

function sectionsOf(score: alphaTab.model.Score): Section[] {
  const starts = score.masterBars.filter((bar) => bar.section);
  return starts.map((bar, i) => ({
    name: bar.section?.text.trim() || bar.section?.marker.trim() || `Sección ${i + 1}`,
    start: bar.index,
    end: (starts[i + 1]?.index ?? score.masterBars.length) - 1,
  }));
}

export function describeScore(score: alphaTab.model.Score): ScoreInfo {
  return {
    title: score.title.trim(),
    artist: score.artist.trim(),
    album: score.album.trim(),
    tempo: score.tempo,
    barCount: score.masterBars.length,
    sections: sectionsOf(score),
  };
}

/**
 * Todas las baterías llegan en el canal 9, y solo, mute y volumen actúan por canal. El sintetizador
 * trata como percusión el canal 9 de cada puerto de 16, así que cada batería recibe el suyo.
 */
export function separateDrums(score: alphaTab.model.Score): void {
  const drums = score.tracks.filter((track) => track.isPercussion);
  drums.forEach((track, i) => {
    track.playbackInfo.primaryChannel = 9 + 16 * i;
    track.playbackInfo.secondaryChannel = 9 + 16 * i;
  });
}

/** Partitura en las pistas sin cuerdas, sea cual sea la elección. */
export function applyNotation(score: alphaTab.model.Score, notation: Notation): void {
  for (const track of score.tracks) {
    const stringed = kindOf(track) === 'stringed';
    for (const staff of track.staves) {
      const hasTab = stringed && staff.isStringed;
      staff.showTablature = hasTab && notation !== 'score';
      staff.showStandardNotation = !hasTab || notation !== 'tab';
    }
  }
}
