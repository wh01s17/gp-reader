import * as alphaTab from '@coderline/alphatab';
import { positionFor } from '../domain/editing';
import { writtenTuning } from '../engine/tuning';
import { fitHarmonic, modelString } from './commands';

const { Note } = alphaTab.model;
type Bar = alphaTab.model.Bar;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;
type Staff = alphaTab.model.Staff;

/** Pasar notas de un instrumento a otro, o a otra afinación, sin que cambie cómo suenan. */

/** Cómo se leen las notas de un pentagrama: sin esto, un traste no dice qué altura es. */
export interface Reading {
  tuning: number[];
  capo: number;
  /** Semitonos que se le restan a lo escrito para saber cómo suena. */
  transposition: number;
  percussion: boolean;
}

export const beatsOf = (bars: readonly Bar[]): Beat[] =>
  bars.flatMap((bar) => bar.voices.flatMap((voice) => voice.beats));

export const readingOf = (staff: Staff): Reading => ({
  tuning: staff.isStringed ? writtenTuning(staff) : [],
  capo: staff.capo,
  transposition: staff.transpositionPitch,
  percussion: staff.isPercussion,
});

export const sameReading = (a: Reading, b: Reading): boolean =>
  a.tuning.join() === b.tuning.join() && a.capo === b.capo && a.transposition === b.transposition;

/** Como está escrita, sin la transposición del instrumento. */
const writtenIn = (note: Note, { tuning, capo }: Reading): number =>
  note.isStringed
    ? note.fret + capo + (tuning[tuning.length - note.string] ?? 0)
    : note.octave * 12 + note.tone;

/** Octavas que se prueban para que un pasaje entre en otro instrumento. Primero, como suena. */
const SHIFTS = [0, -12, 12, -24, 24];

/** La cuerda del otro instrumento más parecida a esa: la mano se queda por donde estaba. */
function likeString(string: number, from: Reading, to: Reading): number {
  const open = from.tuning[string - 1] ?? 0;
  const away = to.tuning.map((midi, i) => [Math.abs(midi - open), Math.abs(i + 1 - string), i + 1]);
  return away.sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0) || (a[1] ?? 0) - (b[1] ?? 0))[0]?.[2] ?? 1;
}

/** Dónde van las notas de un tiempo en otro instrumento, y cuáles se pierden. */
function placesFor(beat: Beat, from: Reading, to: Reading, shifts: readonly number[]) {
  const taken: number[] = [];
  const places = beat.notes.map((note) => {
    const pitch = writtenIn(note, from) - from.transposition + to.transposition;
    const near = note.isStringed ? from.tuning.length - note.string + 1 : 1;
    return {
      note,
      pitch,
      near: note.isStringed ? likeString(near, from, to) : near,
      written: pitch + (shifts[0] ?? 0),
      place: null as ReturnType<typeof positionFor>,
      lost: false,
    };
  });
  if (!to.tuning.length)
    return places.map((each) => ({ ...each, lost: each.written < 0 || each.written > 127 }));
  // Primero las que pueden seguir en su cuerda: las demás se acomodan alrededor.
  for (const onlyNear of [true, false])
    for (const each of places)
      for (const shift of onlyNear ? shifts.slice(0, 1) : shifts) {
        if (each.place) break;
        const place = positionFor(each.pitch + shift, to.tuning, to.capo, each.near, taken);
        if (!place || (onlyNear && place.string !== each.near)) continue;
        taken.push(place.string);
        Object.assign(each, { place, written: each.pitch + shift });
      }
  return places.map((each) => ({ ...each, lost: !each.place }));
}

/**
 * Las mismas alturas en un instrumento que se lee distinto. Lo que no alcanza cambia de octava: `together`,
 * todo el pasaje a la vez, y si no, nota por nota.
 */
export function adapt(
  beats: Beat[],
  from: Reading,
  to: Reading,
  staff: Staff,
  together: boolean,
): void {
  const lostWith = (shift: number) =>
    beats.reduce(
      (sum, beat) => sum + placesFor(beat, from, to, [shift]).filter(({ lost }) => lost).length,
      0,
    );
  const best = () =>
    SHIFTS.map((value) => ({ value, lost: lostWith(value) })).reduce((a, b) =>
      b.lost < a.lost ? b : a,
    ).value;
  const shifts = together ? [best()] : SHIFTS;
  for (const beat of beats) {
    const places = placesFor(beat, from, to, shifts);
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
