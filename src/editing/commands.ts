import * as alphaTab from '@coderline/alphatab';
import type { NoteValue } from '../domain/editing';
import type { EditContext } from '../engine/editable';
import { Change } from './change';
import type { EditCommand } from './commandBus';

const { Beat, Note, SimileMark } = alphaTab.model;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;
type Voice = alphaTab.model.Voice;
type Staff = alphaTab.model.Staff;

/** Un cambio al modelo con nombre. Deshacer y rehacer salen de lo que el cambio dejó anotado. */
export class ScoreCommand implements EditCommand<EditContext> {
  #change: Change | null = null;

  constructor(
    readonly label: string,
    readonly staff: Staff,
    readonly mutate: () => void,
  ) {}

  execute(context: EditContext): boolean {
    if (this.#change) this.#change.redo(context);
    else this.#change = Change.record(context, [this.staff], this.mutate);
    return this.#change !== null;
  }

  undo(context: EditContext): void {
    this.#change?.undo(context);
  }
}

const staffOf = (voice: Voice) => voice.bar.staff;

function setValue(beat: Beat, { duration, dots, triplet }: NoteValue): void {
  beat.duration = duration as unknown as alphaTab.model.Duration;
  beat.dots = dots;
  beat.tupletNumerator = triplet ? 3 : -1;
  beat.tupletDenominator = triplet ? 2 : -1;
  // Un MusicXML puede traer el tiempo que ocupa por separado: ya no vale.
  beat.overrideDisplayDuration = undefined;
}

/** El tiempo del cursor. En el lugar libre, uno nuevo; si estaba vacío, toma la figura elegida. */
function ensureBeat(voice: Voice, index: number, value: NoteValue): Beat {
  voice.bar.simileMark = SimileMark.None;
  const found = voice.beats[index];
  if (found && !found.isEmpty) return found;
  const beat = found ?? new Beat();
  if (!found) voice.addBeat(beat);
  setValue(beat, value);
  beat.isEmpty = false;
  return beat;
}

function untie(note: Note): void {
  if (note.tieOrigin?.tieDestination === note) note.tieOrigin.tieDestination = null;
  note.tieOrigin = null;
  note.isTieDestination = false;
}

/** alphaTab cuenta las cuerdas desde la más grave; fuera del motor, 1 es la más aguda. */
export const modelString = (staff: Staff, string: number) => staff.tuning.length - string + 1;

export const noteOn = (staff: Staff, beat: Beat | undefined, string: number): Note | undefined =>
  beat?.notes.find((note) => note.string === modelString(staff, string));

export function writeFret(
  voice: Voice,
  index: number,
  string: number,
  fret: number,
  value: NoteValue,
): ScoreCommand {
  const staff = staffOf(voice);
  const label = noteOn(staff, voice.beats[index], string) ? 'Cambiar traste' : 'Escribir nota';
  return new ScoreCommand(label, staff, () => {
    const beat = ensureBeat(voice, index, value);
    let note = noteOn(staff, beat, string);
    if (!note) {
      note = new Note();
      note.string = modelString(staff, string);
      beat.addNote(note);
    }
    untie(note);
    note.fret = fret;
  });
}

/** En pistas sin cuerdas. `midi` es la altura que suena. */
export function writePitch(
  voice: Voice,
  index: number,
  midi: number,
  value: NoteValue,
): ScoreCommand {
  const staff = staffOf(voice);
  return new ScoreCommand('Escribir nota', staff, () => {
    const beat = ensureBeat(voice, index, value);
    const written = midi + staff.transpositionPitch;
    const note = new Note();
    note.octave = Math.floor(written / 12);
    note.tone = written % 12;
    beat.addNote(note);
  });
}

/** Sin notas, el tiempo queda como silencio: el compás no se acorta. */
export function removeNote(note: Note): ScoreCommand {
  return new ScoreCommand('Borrar nota', staffOf(note.beat.voice), () =>
    note.beat.removeNote(note),
  );
}

export function writeRest(voice: Voice, index: number, value: NoteValue): ScoreCommand {
  return new ScoreCommand('Escribir silencio', staffOf(voice), () => {
    const beat = ensureBeat(voice, index, value);
    for (const note of [...beat.notes]) beat.removeNote(note);
  });
}

export function changeValue(beat: Beat, value: NoteValue): ScoreCommand {
  return new ScoreCommand('Cambiar duración', staffOf(beat.voice), () => setValue(beat, value));
}

/** Hasta dónde busca alphaTab la nota de la que viene una ligadura. */
const TIE_BARS = 3;

function hasNoteBefore(voice: Voice, index: number, string: number): boolean {
  const { bars } = staffOf(voice);
  const first = Math.max(0, voice.bar.index - TIE_BARS);
  return bars.slice(first, voice.bar.index + 1).some((bar) => {
    const beats = bar.voices[voice.index]?.beats ?? [];
    const before = bar === voice.bar ? beats.slice(0, index) : beats;
    return before.some((beat) => beat.notes.some((note) => note.string === string));
  });
}

/**
 * Liga la nota de esa cuerda con la anterior, o la suelta. Sin nota, escribe la continuación. `null` si
 * antes no hay nada con qué ligarla.
 */
export function toggleTie(
  voice: Voice,
  index: number,
  string: number,
  value: NoteValue,
): ScoreCommand | null {
  const staff = staffOf(voice);
  const tied = noteOn(staff, voice.beats[index], string)?.isTieDestination;
  if (!tied && !hasNoteBefore(voice, index, modelString(staff, string))) return null;
  return new ScoreCommand(tied ? 'Quitar ligadura' : 'Ligar nota', staff, () => {
    const beat = ensureBeat(voice, index, value);
    let note = noteOn(staff, beat, string);
    if (tied && note) return untie(note);
    if (!note) {
      note = new Note();
      note.string = modelString(staff, string);
      note.fret = 0;
      beat.addNote(note);
    }
    note.isTieDestination = true;
  });
}

function reindex(voice: Voice): void {
  voice.beats.forEach((beat, i) => {
    beat.index = i;
  });
}

/** Un silencio antes del cursor. */
export function insertBeat(voice: Voice, index: number, value: NoteValue): ScoreCommand {
  return new ScoreCommand('Insertar tiempo', staffOf(voice), () => {
    voice.bar.simileMark = SimileMark.None;
    const beat = new Beat();
    beat.voice = voice;
    setValue(beat, value);
    beat.isEmpty = false;
    voice.beats.splice(index, 0, beat);
    reindex(voice);
  });
}

/** Un compás nunca se queda sin tiempos: el último se vacía. */
export function removeBeat(beat: Beat): ScoreCommand {
  const { voice } = beat;
  return new ScoreCommand('Borrar tiempo', staffOf(voice), () => {
    for (const note of [...beat.notes]) beat.removeNote(note);
    if (voice.beats.length === 1) {
      const empty = new Beat();
      empty.isEmpty = true;
      voice.beats = [];
      voice.addBeat(empty);
      return;
    }
    voice.beats.splice(voice.beats.indexOf(beat), 1);
    reindex(voice);
  });
}

/** Lleva la nota a otra cuerda con la misma altura. `null` si no se puede tocar ahí o está ocupada. */
export function moveToString(note: Note, string: number): ScoreCommand | null {
  const staff = staffOf(note.beat.voice);
  const target = modelString(staff, string);
  const open = staff.tuning[string - 1];
  const from = staff.tuning[staff.tuning.length - note.string];
  if (open === undefined || from === undefined) return null;
  const fret = note.fret + from - open;
  if (fret < 0 || noteOn(staff, note.beat, string)) return null;
  return new ScoreCommand('Cambiar de cuerda', staff, () => {
    const { beat } = note;
    // El índice por cuerda del tiempo se arma al agregar la nota.
    const { notes } = beat;
    beat.notes = [];
    beat.noteStringLookup.clear();
    note.string = target;
    note.fret = fret;
    untie(note);
    if (note.tieDestination) {
      note.tieDestination.tieOrigin = null;
      note.tieDestination = null;
    }
    for (const each of notes) beat.addNote(each);
  });
}
