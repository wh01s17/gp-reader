import * as alphaTab from '@coderline/alphatab';
import { drumName, isSameDrum } from '../domain/drums';
import type { NoteValue } from '../domain/editing';
import { ensureBeat, removeNote, ScoreCommand, staffOf } from './commands';

const { Note, Track } = alphaTab.model;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;
type Track = alphaTab.model.Track;
type Voice = alphaTab.model.Voice;
type Hit = alphaTab.model.InstrumentArticulation;

/** Los golpes de la batería común. alphaTab solo los entrega puestos en una pista. */
let common: Hit[] | null = null;
function commonHits(): Hit[] {
  if (!common) {
    const track = new Track();
    track.registerDefaultPercussionArticulations();
    common = track.percussionArticulations;
  }
  return common;
}

export const midiOfHit = (note: Note): number =>
  note.getPercussionArticulation()?.outputMidiNumber ?? note.percussionArticulation;

/** Donde se dibuja: la batería de un archivo puede escribirse en otras líneas. */
export const lineOfHit = (note: Note): number => note.getPercussionArticulation()?.staffLine ?? 0;

/** Si esa pista puede tocarlo. No la cambia. */
export const canHit = (track: Track, midi: number): boolean =>
  track.percussionArticulations.some((each) => each.outputMidiNumber === midi) ||
  commonHits().some(({ id }) => id === midi);

/**
 * El número que le toca en esa pista: el lugar en su lista o, si no trae, el de la batería común. Si a la lista le
 * falta, lo agrega: solo dentro de un comando, para que se pueda deshacer.
 */
export function hitIn(track: Track, midi: number): number | null {
  const kit = track.percussionArticulations;
  const hit = commonHits().find(({ id }) => id === midi);
  if (!kit.length) return hit ? midi : null;
  const own = kit.findIndex(({ id, outputMidiNumber }) => id === midi && outputMidiNumber === midi);
  const index = own < 0 ? kit.findIndex((each) => each.outputMidiNumber === midi) : own;
  if (index >= 0) return index;
  return hit ? track.getOrRegisterPercussionArticulation(hit) : null;
}

/** Escribe el golpe junto a los demás del tiempo o, si ya está, lo quita. */
export function toggleHit(voice: Voice, index: number, midi: number, value: NoteValue) {
  const old = voice.beats[index]?.notes.filter((note) => isSameDrum(midiOfHit(note), midi)) ?? [];
  const same = old.find((note) => midiOfHit(note) === midi);
  if (same) return removeNote(same);
  const name = drumName(midi).toLowerCase();
  return new ScoreCommand(`Escribir ${name}`, voice.bar, () => {
    const hit = hitIn(staffOf(voice).track, midi);
    if (hit === null) return;
    const beat = ensureBeat(voice, index, value);
    for (const note of old) beat.removeNote(note);
    const note = new Note();
    note.percussionArticulation = hit;
    beat.addNote(note);
  });
}

/** Otro golpe en lugar de ese, con sus acentos. `null` si el tiempo ya lo tiene. */
export function changeHit(note: Note, midi: number): ScoreCommand | null {
  const { beat } = note;
  if (beat.notes.some((other) => other !== note && isSameDrum(midiOfHit(other), midi))) return null;
  return new ScoreCommand(`Cambiar a ${drumName(midi).toLowerCase()}`, beat.voice.bar, () => {
    note.percussionArticulation =
      hitIn(beat.voice.bar.staff.track, midi) ?? note.percussionArticulation;
  });
}

export const hitAtLine = (beat: Beat | undefined, line: number): Note | undefined =>
  beat?.notes.find((note) => lineOfHit(note) === line);
