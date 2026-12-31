import * as alphaTab from '@coderline/alphatab';
import { handPath, type Moment, type Place } from '../domain/handPath';
import { writtenTuning } from '../engine/tuning';
import { modelString, repitch, ScoreCommand } from './commands';

const { HarmonicType } = alphaTab.model;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;
type Staff = alphaTab.model.Staff;

/** Su sonido depende del lugar, o no tiene altura: no se cambia de cuerda. */
const isFixed = (note: Note) =>
  note.isDead ||
  (note.harmonicType !== HarmonicType.None && note.harmonicType !== HarmonicType.Artificial);

/** De qué nota viene ligada o deslizada: van en una sola cuerda. */
const originOf = (note: Note): Note | null =>
  note.tieOrigin ?? note.hammerPullOrigin ?? note.slideOrigin;

const placeOf = (staff: Staff, note: Note): Place => ({
  // La cuenta es la misma en los dos sentidos.
  string: modelString(staff, note.string),
  fret: note.fret,
});

function plan(staff: Staff, beats: readonly Beat[], near: number | null): Map<Note, Place> {
  const tuning = writtenTuning(staff);
  const inside = new Set(beats.flatMap((beat) => beat.notes));
  const played = beats.filter((beat) => beat.notes.length);
  const moments = played.map((beat, i): Moment => {
    const before = played[i - 1]?.notes ?? [];
    return {
      midis: beat.notes.map(
        (note) => note.fret + staff.capo + (tuning[tuning.length - note.string] ?? 0),
      ),
      fixed: beat.notes.map((note) => {
        const joined = [originOf(note), note.tieDestination, note.slideTarget];
        // Enlazada con lo que no se toca: moverla cortaría el enlace.
        const outside = joined.some((each) => each && !inside.has(each));
        return isFixed(note) || outside ? placeOf(staff, note) : null;
      }),
      from: beat.notes.map((note) => {
        const origin = originOf(note);
        const index = origin ? before.indexOf(origin) : -1;
        return index < 0 ? null : index;
      }),
    };
  });
  const places = new Map<Note, Place>();
  handPath(moments, tuning, staff.capo, near).forEach((found, i) => {
    played[i]?.notes.forEach((note, n) => {
      const place = found?.[n];
      if (!place) return;
      const now = placeOf(staff, note);
      if (now.string !== place.string || now.fret !== place.fret) places.set(note, place);
    });
  });
  return places;
}

/**
 * Las mismas notas donde la mano se mueva menos, o cerca de un traste. `null` si ya están así o no hay
 * instrumento de cuerda.
 */
export function refinger(beats: readonly Beat[], near: number | null = null): ScoreCommand | null {
  const places = new Map<Note, Place>();
  for (const staff of new Set(beats.map(({ voice }) => voice.bar.staff))) {
    if (!staff.isStringed || staff.isPercussion) continue;
    const all = beats.filter(({ voice }) => voice.bar.staff === staff);
    // Cada voz es una línea aparte.
    for (const index of new Set(all.map(({ voice }) => voice.index))) {
      const line = all.filter(({ voice }) => voice.index === index);
      for (const [note, place] of plan(staff, line, near)) places.set(note, place);
    }
  }
  const [first] = places.keys();
  if (!first) return null;
  const staves = [...new Set([...places.keys()].map((note) => note.beat.voice.bar.staff))];
  return new ScoreCommand(
    'Cambiar digitación',
    first.beat.voice.bar,
    () => {
      for (const beat of new Set([...places.keys()].map((note) => note.beat))) {
        const { notes } = beat;
        const { staff } = beat.voice.bar;
        // El índice por cuerda del tiempo se arma al agregar cada nota.
        beat.notes = [];
        beat.noteStringLookup.clear();
        for (const note of notes) {
          const place = places.get(note);
          if (place)
            repitch(note, () => {
              note.string = modelString(staff, place.string);
              note.fret = place.fret;
            });
          beat.addNote(note);
        }
      }
    },
    { staves },
  );
}
