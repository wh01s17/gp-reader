import * as alphaTab from '@coderline/alphatab';
import { beatsText, type Span } from '../domain/editing';
import type { BarRange } from '../domain/types';
import type { EditContext } from '../engine/editable';
import { writeMeter } from './barMarks';
import { blankBar, openBars } from './bars';
import { ScoreCommand, untie } from './commands';
import { adapt, beatsOf, type Reading, readingOf, sameReading } from './reading';
import { keepLyrics, noteWords, type Words } from './words';

const { Bar, Beat, JsonConverter, Note, Score, SimileMark, Staff, SustainPedalMarkerType, Track } =
  alphaTab.model;
type Bar = alphaTab.model.Bar;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;
type Score = alphaTab.model.Score;
type Staff = alphaTab.model.Staff;
type Track = alphaTab.model.Track;

/** Compases copiados. Son una canción aparte: lo que pase después con la original no los toca. */
export interface Clip {
  readonly score: Score;
  readonly readings: Reading[][];
  /** Con todas las pistas, cada una vuelve a la suya. */
  readonly all: boolean;
  readonly count: number;
  readonly name: string;
  /** Solo unos tiempos de esos compases, de una voz. */
  readonly passage?: { staff: number; voice: number; span: Span; count: number };
}

/** Hasta dónde llega una ligadura. */
const TIE_BARS = 4;

/** Un compás escrito como «igual que antes» se copia con las notas que suenan. */
function sourceOf(bar: Bar): Bar {
  if (bar.simileMark === SimileMark.None) return bar;
  const back = bar.simileMark === SimileMark.Simple ? 1 : 2;
  const source = bar.staff.bars[bar.index - back];
  return source ? sourceOf(source) : bar;
}

/** El paso por JSON copia todos los campos y rehace los enlaces: los que apuntaban fuera desaparecen. */
export function cloneOf(score: Score, settings: alphaTab.Settings): Score {
  const clone = JsonConverter.jsObjectToScore(JsonConverter.scoreToJsObject(score), settings);
  const words = score.tracks.flatMap((track) => track.staves.flatMap(({ bars }) => beatsOf(bars)));
  const beats = clone.tracks.flatMap((track) => track.staves.flatMap(({ bars }) => beatsOf(bars)));
  beats.forEach((beat, i) => {
    const lyrics = words[i]?.lyrics;
    beat.lyrics = lyrics ? [...lyrics] : null;
  });
  return clone;
}

/** Los compases de esas pistas, o de todas. No cambia la canción. */
export function copyBars(
  { score, settings }: EditContext,
  { start, end }: BarRange,
  only: Track | null,
): Clip {
  const tracks = only ? [only] : score.tracks;
  const part = new Score();
  part.masterBars = score.masterBars.slice(start, end + 1);
  part.tracks = tracks.map((track) =>
    Object.assign(new Track(), track, {
      staves: track.staves.map((staff) =>
        Object.assign(new Staff(), staff, {
          bars: staff.bars.slice(start, end + 1).map((bar) =>
            Object.assign(new Bar(), bar, {
              voices: sourceOf(bar).voices,
              simileMark: SimileMark.None,
            }),
          ),
        }),
      ),
    }),
  );
  return {
    score: cloneOf(part, settings),
    readings: tracks.map((track) => track.staves.map(readingOf)),
    all: !only,
    count: end - start + 1,
    name: only?.name.trim() || 'todos los instrumentos',
  };
}

interface Target {
  staff: Staff;
  /** Cuál de los copiados. */
  track: number;
  index: number;
}

/** A qué pentagramas va cada uno. Las baterías solo entre ellas: sus notas no son alturas. */
function targetsOf(clip: Clip, near: Bar): Target[] {
  const { score, index: here } = near.staff.track;
  const targets = clip.readings.flatMap((staves, i) => {
    const track = score.tracks[clip.all ? i : here];
    if (!track) return [];
    // De una guitarra a la mano izquierda del piano: al pentagrama del cursor.
    if (!clip.all && staves.length === 1) return [{ staff: near.staff, track: i, index: 0 }];
    return staves.flatMap((_, index) => {
      const staff = track.staves[index];
      return staff ? [{ staff, track: i, index }] : [];
    });
  });
  return targets.filter(
    ({ staff, track, index }) =>
      clip.readings[track]?.[index]?.percussion === readingOf(staff).percussion,
  );
}

/** «2 compases de Guitarra». */
export function clipText({ count, name, passage }: Clip): string {
  const what = passage ? beatsText(passage.count) : `${count} ${count > 1 ? 'compases' : 'compás'}`;
  return `${what} de ${name}`;
}

export const canPaste = (clip: Clip, near: Bar): boolean =>
  clip.passage
    ? clip.readings[0]?.[clip.passage.staff]?.percussion === near.staff.isPercussion
    : targetsOf(clip, near).length > 0;

/** Que las notas copiadas suenen igual en otro instrumento. */
export function settle(beats: Beat[], from: Reading, staff: Staff): void {
  const to = readingOf(staff);
  if (from.percussion) rehome(beats, staff.track);
  else if (!sameReading(from, to)) adapt(beats, from, to, staff, true);
}

/** Los nombres y diagramas de acordes que traiga la copia. */
export function bringChords(source: Staff, staff: Staff): void {
  for (const [id, chord] of source.chords ?? []) {
    if (staff.hasChord(id)) continue;
    // Una tabla nueva: la de antes queda anotada para deshacer.
    staff.chords = new Map(staff.chords);
    staff.addChord(id, chord);
  }
}

/** La hoja y el sonido los buscan por su número: el de la copia ya puede ser de otro. */
export function renumber(beats: Beat[]): void {
  for (const beat of beats) {
    beat.id = new Beat().id;
    for (const note of beat.notes) note.id = new Note().id;
  }
}

/** Cada batería numera sus golpes a su manera: el 3 de una puede ser el 7 de otra. */
function rehome(beats: Beat[], track: Track): void {
  for (const note of beats.flatMap((beat) => beat.notes)) {
    const hit = note.getPercussionArticulation();
    if (!hit) continue;
    // Sin lista propia, el número es el de la batería común.
    note.percussionArticulation = track.percussionArticulations.length
      ? track.getOrRegisterPercussionArticulation(hit)
      : hit.id;
  }
}

/** Pone la música copiada en un compás que ya existe. */
function fill(bar: Bar, source: Bar): void {
  bar.voices = source.voices;
  bar.simileMark = SimileMark.None;
  // Los de «sigue pisado» los agrega alphaTab.
  bar.sustainPedals = source.sustainPedals.filter(
    ({ pedalType }) => pedalType !== SustainPedalMarkerType.Hold,
  );
  for (const pedal of bar.sustainPedals) pedal.bar = bar;
  for (const voice of bar.voices) {
    voice.bar = bar;
    renumber(voice.beats);
  }
}

/** Las que venían ligadas desde antes de ese compás: lo de antes ya no es lo mismo. */
const tiedInto = (staff: Staff, index: number): Note[] =>
  beatsOf(staff.bars.slice(index, index + TIE_BARS))
    .flatMap((beat) => beat.notes)
    .filter(({ tieOrigin }) => tieOrigin && tieOrigin.beat.voice.bar.index < index);

const countText = (count: number) => (count > 1 ? `${count} compases` : 'compás');

/**
 * Pega desde ese compás, encima de lo que haya, o antes de él en compases nuevos. Si la canción se acaba, se
 * alarga. `null` si no hay dónde.
 */
export function pasteBars(near: Bar, clip: Clip, insert: boolean): ScoreCommand | null {
  const { score } = near.staff.track;
  const { index: at } = near;
  const { count } = clip;
  const targets = targetsOf(clip, near);
  if (!targets.length) return null;
  const settings = new alphaTab.Settings();
  const staves = score.tracks.flatMap((track) => track.staves);
  const grows = insert || at + count > score.masterBars.length;
  return new ScoreCommand(
    `Pegar ${countText(count)}`,
    near,
    () => {
      const words: Words = new Map();
      keepLyrics(
        targets.map(({ staff }) => staff).concat(grows ? staves : []),
        () => {
          const copy = cloneOf(clip.score, settings);
          const loose = targets.flatMap(({ staff }) => tiedInto(staff, insert ? at : at + count));
          if (insert) openBars(score, at, count);
          else openBars(score, score.masterBars.length, at + count - score.masterBars.length);
          // Los nuevos llevan la cifra de lo copiado, para que la música quepa.
          if (insert)
            copy.masterBars.forEach((master, i) => {
              writeMeter(score, [at + i], {
                numerator: master.timeSignatureNumerator,
                denominator: master.timeSignatureDenominator,
              });
            });
          for (const { staff, track, index } of targets) {
            const source = copy.tracks[track]?.staves[index];
            const from = clip.readings[track]?.[index];
            if (!source || !from) continue;
            noteWords(words, beatsOf(source.bars));
            settle(beatsOf(source.bars), from, staff);
            bringChords(source, staff);
            source.bars.forEach((bar, i) => {
              const target = staff.bars[at + i];
              if (target) fill(target, bar);
            });
          }
          for (const note of loose) untie(note);
        },
        words,
      );
    },
    {
      staves: grows ? staves : targets.map(({ staff }) => staff),
      from: at - TIE_BARS,
      to: at + count + 2 * TIE_BARS,
    },
  );
}

/** Deja los compases sin notas, en una pista o en todas. No los quita. */
export function clearBars(near: Bar, { start, end }: BarRange, all: boolean): ScoreCommand {
  const { track } = near.staff;
  const staves = all ? track.score.tracks.flatMap((each) => each.staves) : track.staves;
  return new ScoreCommand(
    `Cortar ${countText(end - start + 1)}`,
    near,
    () => {
      const loose = staves.flatMap((staff) => tiedInto(staff, end + 1));
      keepLyrics(staves, () => {
        for (const staff of staves)
          for (const bar of staff.bars.slice(start, end + 1)) fill(bar, blankBar(bar));
      });
      for (const note of loose) untie(note);
    },
    { staves, from: start - TIE_BARS, to: end + 2 * TIE_BARS },
  );
}
