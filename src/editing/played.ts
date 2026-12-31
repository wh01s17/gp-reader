import * as alphaTab from '@coderline/alphatab';
import { isSameDrum } from '../domain/drums';
import type { NoteValue } from '../domain/editing';
import { handPath, type Moment } from '../domain/handPath';
import { ensureBeat, modelString, pitchedNote, ScoreCommand, staffOf } from './commands';
import { canHit, hitIn } from './drums';

const { Note } = alphaTab.model;
type Note = alphaTab.model.Note;
type Voice = alphaTab.model.Voice;

/** El tiempo anterior: la mano viene de ahí. */
function handBefore(voice: Voice, index: number): Moment[] {
  const beat = voice.beats[index - 1] ?? voice.bar.previousBar?.voices[voice.index]?.beats.at(-1);
  if (!beat?.notes.length) return [];
  const { staff } = voice.bar;
  return [
    {
      midis: beat.notes.map(
        (note) => note.fret + staff.capo + (staff.tuning[staff.tuning.length - note.string] ?? 0),
      ),
      fixed: beat.notes.map((note) => ({
        string: modelString(staff, note.string),
        fret: note.fret,
      })),
    },
  ];
}

function notesFor(voice: Voice, index: number, midis: readonly number[]): Note[] | null {
  const staff = staffOf(voice);
  if (staff.isPercussion)
    return midis.flatMap((midi) => {
      const hit = hitIn(staff.track, midi);
      if (hit === null) return [];
      const note = new Note();
      note.percussionArticulation = hit;
      return [note];
    });
  if (!staff.isStringed) return midis.map((midi) => pitchedNote(staff, midi));
  const written = midis.map((midi) => midi + staff.transpositionPitch);
  const moments = [...handBefore(voice, index), { midis: written }];
  const places = handPath(moments, staff.tuning, staff.capo).at(-1);
  if (!places) return null;
  return places.map(({ string, fret }) => {
    const note = new Note();
    note.string = modelString(staff, string);
    note.fret = fret;
    return note;
  });
}

/**
 * Lo que se toca a la vez en un teclado MIDI, en lugar de lo que haya en el tiempo. `midis` es lo que suena. `null`
 * si el instrumento no lo alcanza.
 */
export function writePlayed(
  voice: Voice,
  index: number,
  midis: readonly number[],
  value: NoteValue,
): ScoreCommand | null {
  const { track, isPercussion } = staffOf(voice);
  // Buscar el golpe puede agregarlo a la pista, y eso va dentro del comando.
  const possible = isPercussion
    ? midis.every(
        (midi, i) =>
          canHit(track, midi) && !midis.slice(0, i).some((other) => isSameDrum(other, midi)),
      )
    : notesFor(voice, index, midis);
  if (!possible) return null;
  const label = midis.length > 1 ? 'Escribir acorde' : 'Escribir nota';
  return new ScoreCommand(label, voice.bar, () => {
    const notes = notesFor(voice, index, midis) ?? [];
    const beat = ensureBeat(voice, index, value);
    for (const note of [...beat.notes]) beat.removeNote(note);
    for (const note of notes) beat.addNote(note);
  });
}
