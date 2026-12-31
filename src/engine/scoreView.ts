import type * as alphaTab from '@coderline/alphatab';
import { MIN_FRETS } from '../domain/fretboard';
import type { ScoreInfo, Section, TrackKind, TrackView } from '../domain/types';
import type { Notation } from '../domain/view';
import { writtenStringTuning, writtenTuning } from './tuning';

type Track = alphaTab.model.Track;

/** Lo que trae el archivo y aquí se cambia solo para verlo u oírlo. */
const writtenChannels = new WeakMap<Track, number[]>();
const writtenView = new WeakMap<
  alphaTab.model.Staff,
  { tab: boolean; notes: boolean; stringed: boolean }
>();

function kindOf(track: Track): TrackKind {
  // La percusión también trae seis "cuerdas" en cero: se decide antes que isStringed.
  if (track.isPercussion) return 'percussion';
  return track.staves.some((staff) => staff.isStringed) ? 'stringed' : 'pitched';
}

function channelsOf(track: Track): number[] {
  return [track.playbackInfo.primaryChannel, track.playbackInfo.secondaryChannel];
}

/** Hasta qué traste y entre qué notas se mueve la pista, y cuánto toca en cada compás. */
function extentOf(track: Track): Pick<TrackView, 'fretCount' | 'range' | 'notesPerBar' | 'hits'> {
  const notesPerBar: number[] = [];
  const hits = new Set<number>();
  let fretCount = MIN_FRETS;
  let low = Number.POSITIVE_INFINITY;
  let high = Number.NEGATIVE_INFINITY;
  for (const staff of track.staves)
    for (const bar of staff.bars)
      for (const voice of bar.voices)
        for (const beat of voice.beats)
          for (const note of beat.notes) {
            notesPerBar[bar.index] = (notesPerBar[bar.index] ?? 0) + 1;
            if (note.isPercussion) hits.add(note.realValue);
            if (note.isStringed) fretCount = Math.max(fretCount, note.fret + staff.capo);
            low = Math.min(low, note.realValue);
            high = Math.max(high, note.realValue);
          }
  const bars = track.staves[0]?.bars.length ?? 0;
  return {
    fretCount,
    range: low <= high ? { low, high } : null,
    hits: [...hits].sort((a, b) => a - b),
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
    if (!writtenChannels.has(track)) writtenChannels.set(track, channelsOf(track));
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
      const { isStringed, showTablature: tab, showStandardNotation: notes } = staff;
      const view = writtenView.get(staff);
      if (!view) writtenView.set(staff, { tab, notes, stringed: isStringed });
      // Editando se le pusieron o se le quitaron las cuerdas: la tablatura va con ellas.
      else if (view.stringed !== isStringed)
        writtenView.set(staff, { tab: isStringed, notes: true, stringed: isStringed });
      staff.showTablature = hasTab && notation !== 'score';
      staff.showStandardNotation = !hasTab || notation !== 'tab';
    }
  }
}

/**
 * Hace algo con la canción como la trae su archivo: qué pentagramas muestra, los canales de las baterías y
 * la afinación. Son ajustes de práctica, no ediciones, y no deben llegar al archivo guardado.
 */
export function asWritten<T>(score: alphaTab.model.Score, work: () => T): T {
  const undo: (() => void)[] = [];
  for (const track of score.tracks) {
    const info = track.playbackInfo;
    const { primaryChannel, secondaryChannel } = info;
    const [first, second] = writtenChannels.get(track) ?? [];
    info.primaryChannel = first ?? primaryChannel;
    info.secondaryChannel = second ?? secondaryChannel;
    undo.push(() => Object.assign(info, { primaryChannel, secondaryChannel }));
    for (const staff of track.staves) {
      const { showTablature, showStandardNotation, stringTuning } = staff;
      const view = writtenView.get(staff);
      staff.showTablature = view?.tab ?? showTablature;
      staff.showStandardNotation = view?.notes ?? showStandardNotation;
      staff.stringTuning = writtenStringTuning(staff);
      undo.push(() => Object.assign(staff, { showTablature, showStandardNotation, stringTuning }));
    }
  }
  try {
    return work();
  } finally {
    for (const back of undo) back();
  }
}
