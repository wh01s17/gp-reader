import type * as alphaTab from '@coderline/alphatab';
import { MIN_FRETS } from '../domain/fretboard';
import type { ScoreInfo, Section, TrackKind, TrackView } from '../domain/types';
import type { Notation } from '../domain/view';
import { writtenTuning } from './tuning';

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
    const staff = track.staves.find((s) => s.isStringed) ?? track.staves[0];
    const channels = channelsOf(track);
    return {
      index: track.index,
      name: track.name.trim() || `Pista ${track.index + 1}`,
      kind,
      program: track.playbackInfo.program,
      ...extentOf(track),
      tuning: kind === 'stringed' && staff ? [...staff.tuning] : [],
      writtenTuning: kind === 'stringed' && staff ? writtenTuning(staff) : [],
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
    meters: score.masterBars.map((bar) => ({
      numerator: bar.timeSignatureNumerator,
      denominator: bar.timeSignatureDenominator,
    })),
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

/** Qué suena y cuándo, para saber si dos pentagramas dicen lo mismo. */
const contentOf = (staff: alphaTab.model.Staff) =>
  staff.bars
    .flatMap((bar) => bar.voices.flatMap((voice) => voice.beats))
    .flatMap((beat) => beat.notes.map((note) => `${beat.absolutePlaybackStart}:${note.realValue}`))
    .sort()
    .join();

/**
 * MuseScore y otros exportan la guitarra a MusicXML como dos pentagramas con las mismas notas, uno en
 * partitura y otro en tablatura. Queda solo el segundo, que puede mostrarse de las dos formas: con ambos
 * las notas sonarían dos veces y no se podría ocultar la partitura. Devuelve si cambió algo.
 */
export function joinLinkedStaves(score: alphaTab.model.Score): boolean {
  let changed = false;
  for (const track of score.tracks) {
    const [plain, tab] = track.staves;
    if (track.isPercussion || track.staves.length !== 2 || !plain || !tab) continue;
    if (plain.isStringed || !tab.isStringed || contentOf(plain) !== contentOf(tab)) continue;
    tab.displayTranspositionPitch = plain.displayTranspositionPitch;
    tab.bars.forEach((bar, i) => {
      const source = plain.bars[i];
      if (!source) return;
      bar.clef = source.clef;
      bar.clefOttava = source.clefOttava;
      bar.keySignature = source.keySignature;
      bar.keySignatureType = source.keySignatureType;
    });
    track.staves = [tab];
    tab.index = 0;
    changed = true;
  }
  return changed;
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
