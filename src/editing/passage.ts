import * as alphaTab from '@coderline/alphatab';
import { writtenFifths } from '../domain/barMarks';
import { transposeChordName } from '../domain/chords';
import type { Span } from '../domain/editing';
import { isBlank } from '../engine/fill';
import { ScoreCommand, untie } from './commands';
import { adapt, beatsOf, readingOf } from './reading';

const { Beat, Chord, NoteAccidentalMode } = alphaTab.model;
type Bar = alphaTab.model.Bar;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;
type Staff = alphaTab.model.Staff;

/** Cambios a varios tiempos a la vez. */

/** Los tiempos escritos entre esos dos, incluidos, en una voz. */
export function beatsBetween(staff: Staff, voice: number, { from, to }: Span): Beat[] {
  return staff.bars.slice(from.bar, to.bar + 1).flatMap((bar) => {
    const beats = bar.voices[voice]?.beats ?? [];
    return beats.filter(
      (beat, i) =>
        !isBlank(beat) &&
        (bar.index > from.bar || i >= from.beat) &&
        (bar.index < to.bar || i <= to.beat),
    );
  });
}

const stavesOf = (beats: readonly Beat[]): Staff[] => [
  ...new Set(beats.map((beat) => beat.voice.bar.staff)),
];

/** Quedan como silencios: los compases no se acortan. */
export function silence(beats: readonly Beat[], label = 'Borrar notas'): ScoreCommand | null {
  const [first] = beats;
  const notes = beats.flatMap((beat) => beat.notes);
  if (!first || !notes.length) return null;
  return new ScoreCommand(label, first.voice.bar, () => {
    for (const note of notes) note.beat.removeNote(note);
  });
}

/** Un compás nunca se queda sin tiempos: si se van todos, queda vacío. */
export function removeBeats(beats: readonly Beat[]): ScoreCommand | null {
  const [first] = beats;
  if (!first) return null;
  return new ScoreCommand('Borrar tiempos', first.voice.bar, () => {
    for (const beat of beats) for (const note of [...beat.notes]) beat.removeNote(note);
    for (const voice of new Set(beats.map((beat) => beat.voice))) {
      voice.beats = voice.beats.filter((beat) => !beats.includes(beat));
      if (!voice.beats.length) {
        const empty = new Beat();
        empty.isEmpty = true;
        voice.addBeat(empty);
      }
      voice.beats.forEach((beat, i) => {
        beat.index = i;
      });
    }
  });
}

/** El diagrama diría dónde no es: queda el nombre del acorde nuevo. */
function renameChords(beats: readonly Beat[], semitones: number): void {
  const left = new Map<Staff, Set<string>>();
  for (const beat of beats) {
    const { chord, chordId } = beat;
    if (!chord || !chordId) continue;
    const { staff } = beat.voice.bar;
    left.set(staff, (left.get(staff) ?? new Set()).add(chordId));
    const id = `${chordId}${semitones > 0 ? '+' : ''}${semitones}`;
    if (!staff.hasChord(id)) {
      const moved = new Chord();
      moved.name = transposeChordName(chord.name, semitones, beat.voice.bar.keySignature < 0);
      moved.showName = chord.showName;
      moved.showDiagram = false;
      moved.showFingering = false;
      // Una tabla nueva: la de antes queda anotada para deshacer.
      staff.chords = new Map(staff.chords);
      staff.addChord(id, moved);
    }
    beat.chordId = id;
  }
  // Los que ya nadie usa seguirían en la lista de diagramas.
  for (const [staff, ids] of left) {
    const used = new Set(beatsOf(staff.bars).map((beat) => beat.chordId));
    staff.chords = new Map(
      [...(staff.chords ?? [])].filter(([id]) => used.has(id) || !ids.has(id)),
    );
  }
}

/** Sube o baja esas notas. Las de cuerda siguen en la suya si alcanzan. Lo demás cambia de octava. */
function move(staff: Staff, beats: Beat[], semitones: number): void {
  const chosen = new Set(beats);
  const reading = readingOf(staff);
  if (reading.percussion) return;
  // Ligadas a algo que no se mueve ya no son la misma nota.
  const loose: Note[] = [];
  for (const { notes } of beats)
    for (const note of notes) {
      if (note.tieOrigin && !chosen.has(note.tieOrigin.beat)) loose.push(note);
      if (note.tieDestination && !chosen.has(note.tieDestination.beat))
        loose.push(note.tieDestination);
    }
  const from = { ...reading, transposition: reading.transposition - semitones };
  adapt(beats, from, reading, staff, false);
  for (const note of loose) untie(note);
  if (semitones % 12 === 0) return;
  renameChords(beats, semitones);
  // Cómo se escribe lo vuelve a decidir la armadura.
  for (const { notes } of beats)
    for (const note of notes) note.accidentalMode = NoteAccidentalMode.Default;
}

/** Solo lo elegido. La batería no tiene alturas. */
export function transpose(beats: readonly Beat[], semitones: number): ScoreCommand | null {
  const [first] = beats.filter((beat) => !beat.voice.bar.staff.isPercussion);
  if (!first || !semitones || !beats.some((beat) => beat.notes.length)) return null;
  const staves = stavesOf(beats);
  return new ScoreCommand(
    nameOf(semitones),
    first.voice.bar,
    () => {
      for (const staff of staves)
        move(
          staff,
          beats.filter((beat) => beat.voice.bar.staff === staff),
          semitones,
        );
    },
    { staves },
  );
}

/** Todos los instrumentos, y con ellos la tonalidad. */
export function transposeSong(near: Bar, semitones: number): ScoreCommand | null {
  const { score } = near.staff.track;
  const staves = score.tracks.flatMap((track) => track.staves);
  const pitched = staves.filter((staff) => !staff.isPercussion);
  if (!semitones || !pitched.length) return null;
  return new ScoreCommand(
    `${nameOf(semitones)} toda la canción`,
    near,
    () => {
      for (const staff of staves)
        for (const bar of staff.bars)
          bar.keySignature = writtenFifths(
            bar.keySignature as number,
            -semitones,
          ) as unknown as alphaTab.model.KeySignature;
      for (const staff of pitched) move(staff, beatsOf(staff.bars), semitones);
    },
    // Desde el primer compás: se redibuja la hoja entera.
    { staves, from: 0 },
  );
}

const nameOf = (semitones: number): string => {
  const [verb, by] = [semitones > 0 ? 'Subir' : 'Bajar', Math.abs(semitones)];
  if (by === 12) return `${verb} una octava`;
  return `${verb} ${by === 1 ? 'un semitono' : `${by} semitonos`}`;
};
