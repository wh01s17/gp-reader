import * as alphaTab from '@coderline/alphatab';
import { positionFor } from '../domain/editing';
import type { BarRange } from '../domain/types';
import type { EditContext } from '../engine/editable';
import { writtenTuning } from '../engine/tuning';
import { writeMeter } from './barMarks';
import { blankBar, openBars } from './bars';
import { fitHarmonic, modelString, ScoreCommand, untie } from './commands';

const { Bar, Beat, JsonConverter, Note, Score, SimileMark, Staff, SustainPedalMarkerType, Track } =
  alphaTab.model;
type Bar = alphaTab.model.Bar;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;
type Score = alphaTab.model.Score;
type Staff = alphaTab.model.Staff;
type Track = alphaTab.model.Track;

/** Cómo se leen las notas de un pentagrama: sin esto, un traste no dice qué altura es. */
interface Reading {
  tuning: number[];
  capo: number;
  /** Semitonos que se le restan a lo escrito para saber cómo suena. */
  transposition: number;
  percussion: boolean;
}

/** Compases copiados. Son una canción aparte: lo que pase después con la original no los toca. */
export interface Clip {
  readonly score: Score;
  readonly readings: Reading[][];
  /** Con todas las pistas, cada una vuelve a la suya. */
  readonly all: boolean;
  readonly count: number;
  readonly name: string;
}

/** Hasta dónde llega una ligadura. */
const TIE_BARS = 4;

const beatsOf = (bars: readonly Bar[]): Beat[] =>
  bars.flatMap((bar) => bar.voices.flatMap((voice) => voice.beats));

const readingOf = (staff: Staff): Reading => ({
  tuning: staff.isStringed ? writtenTuning(staff) : [],
  capo: staff.capo,
  transposition: staff.transpositionPitch,
  percussion: staff.isPercussion,
});

/** Un compás escrito como «igual que antes» se copia con las notas que suenan. */
function sourceOf(bar: Bar): Bar {
  if (bar.simileMark === SimileMark.None) return bar;
  const back = bar.simileMark === SimileMark.Simple ? 1 : 2;
  const source = bar.staff.bars[bar.index - back];
  return source ? sourceOf(source) : bar;
}

/** El paso por JSON copia todos los campos y rehace los enlaces: los que apuntaban fuera desaparecen. */
function cloneOf(score: Score, settings: alphaTab.Settings): Score {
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
export const clipText = ({ count, name }: Clip): string =>
  `${count > 1 ? `${count} compases` : '1 compás'} de ${name}`;

export const canPaste = (clip: Clip, near: Bar): boolean => targetsOf(clip, near).length > 0;

const sameReading = (a: Reading, b: Reading): boolean =>
  a.tuning.join() === b.tuning.join() && a.capo === b.capo && a.transposition === b.transposition;

/** Como está escrita, sin la transposición del instrumento. */
const writtenIn = (note: Note, { tuning, capo }: Reading): number =>
  note.isStringed
    ? note.fret + capo + (tuning[tuning.length - note.string] ?? 0)
    : note.octave * 12 + note.tone;

/** Octavas que se prueban para que un pasaje entre en otro instrumento. Primero, como suena. */
const SHIFTS = [0, -12, 12, -24, 24];

/** Dónde van las notas de un tiempo en otro instrumento, y cuáles se pierden. */
function placesFor(beat: Beat, from: Reading, to: Reading, shift: number) {
  const taken: number[] = [];
  return beat.notes.map((note) => {
    const written = writtenIn(note, from) - from.transposition + to.transposition + shift;
    if (!to.tuning.length) return { note, written, place: null, lost: written < 0 };
    const near = note.isStringed ? from.tuning.length - note.string + 1 : 1;
    const place = positionFor(written, to.tuning, to.capo, near, taken);
    if (place) taken.push(place.string);
    return { note, written, place, lost: !place };
  });
}

/** Las mismas alturas en un instrumento que se lee distinto. */
function adapt(beats: Beat[], from: Reading, to: Reading, staff: Staff): void {
  const lostWith = (shift: number) =>
    beats.reduce(
      (sum, beat) => sum + placesFor(beat, from, to, shift).filter(({ lost }) => lost).length,
      0,
    );
  const shift = SHIFTS.map((value) => ({ value, lost: lostWith(value) })).reduce((best, each) =>
    each.lost < best.lost ? each : best,
  ).value;
  for (const beat of beats) {
    const places = placesFor(beat, from, to, shift);
    const trills = new Map(
      beat.notes.map((note) => [note, note.isTrill ? note.trillValue - writtenIn(note, from) : 0]),
    );
    beat.notes = [];
    beat.noteStringLookup.clear();
    const blank = new Note();
    for (const { note, written, place, lost } of places) {
      // Con otras cuerdas los enlaces pueden no calzar: alphaTab los busca de nuevo.
      note.tieOrigin = null;
      note.tieDestination = null;
      note.hammerPullOrigin = null;
      note.hammerPullDestination = null;
      note.slideOrigin = null;
      note.slideTarget = null;
      if (lost) continue;
      note.string = place ? modelString(staff, place.string) : blank.string;
      note.fret = place ? place.fret : blank.fret;
      note.octave = place ? blank.octave : Math.floor(written / 12);
      note.tone = place ? blank.tone : written % 12;
      if (trills.get(note)) note.trillValue = written + (trills.get(note) ?? 0);
      if (place) fitHarmonic(note);
      beat.addNote(note);
    }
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
    // La hoja y el sonido los buscan por su número: el de la copia ya puede ser de otro.
    for (const beat of voice.beats) {
      beat.id = new Beat().id;
      for (const note of beat.notes) note.id = new Note().id;
    }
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
        const to = readingOf(staff);
        if (from.percussion) rehome(beatsOf(source.bars), staff.track);
        else if (!sameReading(from, to)) adapt(beatsOf(source.bars), from, to, staff);
        for (const [id, chord] of source.chords ?? [])
          if (!staff.hasChord(id)) staff.addChord(id, chord);
        source.bars.forEach((bar, i) => {
          const target = staff.bars[at + i];
          if (target) fill(target, bar);
        });
      }
      for (const note of loose) untie(note);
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
      for (const staff of staves)
        for (const bar of staff.bars.slice(start, end + 1)) fill(bar, blankBar(bar));
      for (const note of loose) untie(note);
    },
    { staves, from: start - TIE_BARS, to: end + 2 * TIE_BARS },
  );
}
