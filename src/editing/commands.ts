import * as alphaTab from '@coderline/alphatab';
import { DURATIONS, type Duration, type EditCursor, type NoteValue } from '../domain/editing';
import { harmonicNode } from '../domain/effects';
import type { EditContext } from '../engine/editable';
import { isBlank } from '../engine/fill';
import { writtenTuning } from '../engine/tuning';
import { Change, type Scope } from './change';
import type { EditCommand } from './commandBus';
import { firstOf, isGrace, reindex } from './grace';

const { Beat, HarmonicType, Note, SimileMark } = alphaTab.model;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;
type Voice = alphaTab.model.Voice;
type Staff = alphaTab.model.Staff;

/** Un cambio al modelo con nombre. Deshacer y rehacer salen de lo que el cambio dejó anotado. */
export class ScoreCommand implements EditCommand<EditContext> {
  #change: Change | null = null;
  /** Dónde estaba el cursor: deshacer lleva ahí. */
  place: EditCursor | null = null;

  constructor(
    readonly label: string,
    /** El que cambia. Los demás, a lo más, por arrastre de este. */
    readonly bar: alphaTab.model.Bar,
    readonly mutate: () => void,
    readonly scope: Scope = { staves: [bar.staff] },
  ) {}

  /** Cambia cuántos compases hay. */
  get movesBars(): boolean {
    return this.scope.from !== undefined;
  }

  /** Cambia el nombre, las cuerdas o el instrumento de una pista. */
  get changesTracks(): boolean {
    return false;
  }

  execute(context: EditContext): boolean {
    if (this.#change) this.#change.redo(context);
    else this.#change = Change.record(context, this.scope, this.mutate);
    return this.#change !== null;
  }

  undo(context: EditContext): void {
    this.#change?.undo(context);
  }
}

export const staffOf = (voice: Voice) => voice.bar.staff;

export function figureOf(beat: Beat): NoteValue {
  const duration = beat.duration as unknown as Duration;
  const known = DURATIONS.includes(duration);
  return {
    // Las que casi nadie usa (cuadrada, garrapatea) se muestran como la más parecida.
    duration: known ? duration : (duration as number) > 64 ? 64 : 1,
    dots: Math.min(2, beat.dots) as NoteValue['dots'],
    triplet: beat.tupletNumerator === 3 && beat.tupletDenominator === 2,
  };
}

/** Solo lo indicado: cambiar el puntillo no deshace un quintillo que ya estaba. */
function setValue(beat: Beat, { duration, dots, triplet }: Partial<NoteValue>): void {
  if (duration !== undefined) beat.duration = duration as unknown as alphaTab.model.Duration;
  if (dots !== undefined) beat.dots = dots;
  if (triplet !== undefined) {
    beat.tupletNumerator = triplet ? 3 : -1;
    beat.tupletDenominator = triplet ? 2 : -1;
  }
  // Un MusicXML puede traer el tiempo que ocupa por separado: ya no vale.
  beat.overrideDisplayDuration = undefined;
}

function dynamicsBefore(voice: Voice, beat: Beat): alphaTab.model.DynamicValue | undefined {
  const { bars } = voice.bar.staff;
  for (let index = voice.bar.index; index >= 0; index--) {
    const beats = bars[index]?.voices[voice.index]?.beats ?? [];
    const before = index === voice.bar.index ? beats.slice(0, beats.indexOf(beat)) : beats;
    const last = before.findLast((each) => each.notes.length);
    if (last) return last.dynamics;
  }
}

/** El tiempo del cursor. En el lugar libre, uno nuevo; si estaba vacío, toma la figura elegida. */
export function ensureBeat(voice: Voice, index: number, value: NoteValue): Beat {
  voice.bar.simileMark = SimileMark.None;
  const found = voice.beats[index];
  if (found && !isBlank(found)) return found;
  const beat = found ?? new Beat();
  if (!found) voice.addBeat(beat);
  setValue(beat, value);
  beat.isEmpty = false;
  // Una nota nueva suena tan fuerte como lo que viene sonando.
  const main = voice.index ? voice.bar.voices[0] : undefined;
  const dynamics =
    dynamicsBefore(voice, beat) ?? main?.beats.find((each) => each.notes.length)?.dynamics;
  if (dynamics !== undefined) beat.dynamics = dynamics;
  // Y no hace falta escribirlo de nuevo.
  if (dynamics !== undefined || main) beat.showDynamics = false;
  return beat;
}

export function untie(note: Note): void {
  if (note.tieOrigin?.tieDestination === note) note.tieOrigin.tieDestination = null;
  note.tieOrigin = null;
  note.isTieDestination = false;
}

/** alphaTab cuenta las cuerdas desde la más grave; fuera del motor, 1 es la más aguda. */
export const modelString = (staff: Staff, string: number) => staff.tuning.length - string + 1;

export const noteOn = (staff: Staff, beat: Beat | undefined, string: number): Note | undefined =>
  beat?.notes.find((note) => note.string === modelString(staff, string));

/** Como suena, sin armónico: contra eso se mide el trino. */
export const soundOf = (note: Note): number =>
  note.isStringed ? note.fret + note.stringTuning : note.calculateRealValue(false, false);

/**
 * Cambia la altura de una nota y lleva consigo lo que depende de ella: el trino sigue a la misma distancia,
 * y un armónico natural suena en otro punto de la cuerda, o no existe.
 */
export function repitch(note: Note, change: () => void): void {
  const trill = note.isTrill ? note.trillValue - soundOf(note) : null;
  change();
  if (trill !== null) note.trillValue = soundOf(note) + trill;
  fitHarmonic(note);
}

/** Un armónico natural depende del traste: en algunos no existe. */
export function fitHarmonic(note: Note): void {
  if (note.harmonicType !== HarmonicType.Natural) return;
  const node = harmonicNode(note.fret);
  note.harmonicValue = node ?? 0;
  if (node === null) note.harmonicType = HarmonicType.None;
}

export function writeFret(
  voice: Voice,
  index: number,
  string: number,
  fret: number,
  value: NoteValue,
): ScoreCommand {
  const staff = staffOf(voice);
  const label = noteOn(staff, voice.beats[index], string) ? 'Cambiar traste' : 'Escribir nota';
  return new ScoreCommand(label, voice.bar, () => {
    const beat = ensureBeat(voice, index, value);
    let note = noteOn(staff, beat, string);
    if (!note) {
      note = new Note();
      note.string = modelString(staff, string);
      beat.addNote(note);
    }
    untie(note);
    repitch(note, () => {
      note.fret = fret;
    });
  });
}

/** Para pistas sin cuerdas. `midi` es la altura que suena. */
export function pitchedNote(staff: Staff, midi: number): Note {
  const written = midi + staff.transpositionPitch;
  const note = new Note();
  note.octave = Math.floor(written / 12);
  note.tone = written % 12;
  return note;
}

export function writePitch(
  voice: Voice,
  index: number,
  midi: number,
  value: NoteValue,
): ScoreCommand {
  const staff = staffOf(voice);
  return new ScoreCommand('Escribir nota', voice.bar, () => {
    const beat = ensureBeat(voice, index, value);
    beat.addNote(pitchedNote(staff, midi));
  });
}

/** Sin notas, el tiempo queda como silencio: el compás no se acorta. Una apoyatura se va entera. */
export function removeNote(note: Note): ScoreCommand {
  if (isGrace(note.beat) && note.beat.notes.length === 1) return removeBeat(note.beat);
  return new ScoreCommand('Borrar nota', note.beat.voice.bar, () => note.beat.removeNote(note));
}

export function writeRest(voice: Voice, index: number, value: NoteValue): ScoreCommand {
  const grace = voice.beats[index];
  if (grace && isGrace(grace)) return removeBeat(grace);
  return new ScoreCommand('Escribir silencio', voice.bar, () => {
    const beat = ensureBeat(voice, index, value);
    for (const note of [...beat.notes]) beat.removeNote(note);
  });
}

export function changeValue(
  beats: readonly Beat[],
  value: Partial<NoteValue>,
): ScoreCommand | null {
  const [first] = beats;
  if (!first) return null;
  return new ScoreCommand('Cambiar duración', first.voice.bar, () => {
    for (const beat of beats) setValue(beat, value);
  });
}

/** Hasta dónde busca alphaTab la nota de la que viene una ligadura. */
const TIE_BARS = 3;

/** La nota de la que vendría una ligadura en ese tiempo. */
export function noteBefore(
  voice: Voice,
  index: number,
  same: (note: Note) => boolean,
): Note | undefined {
  const { bars } = staffOf(voice);
  const first = Math.max(0, voice.bar.index - TIE_BARS);
  return bars
    .slice(first, voice.bar.index + 1)
    .flatMap((bar) => {
      const beats = bar.voices[voice.index]?.beats ?? [];
      return bar === voice.bar ? beats.slice(0, index) : beats;
    })
    .flatMap((beat) => beat.notes)
    .findLast(same);
}

/** Liga con la anterior de la misma altura. Sirve para cuerdas y teclas: copia de ella lo que falte. */
export function tieTo(
  voice: Voice,
  index: number,
  note: Note | undefined,
  origin: Note | undefined,
  value: NoteValue,
): ScoreCommand | null {
  const tied = note?.isTieDestination;
  if (!tied && !origin) return null;
  return new ScoreCommand(tied ? 'Quitar ligadura' : 'Ligar nota', voice.bar, () => {
    if (tied && note) return untie(note);
    const beat = ensureBeat(voice, index, value);
    let target = note;
    if (!target && origin) {
      target = new Note();
      target.string = origin.string;
      target.fret = origin.fret;
      target.octave = origin.octave;
      target.tone = origin.tone;
      target.accidentalMode = origin.accidentalMode;
      beat.addNote(target);
    }
    if (target) target.isTieDestination = true;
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
  const origin = noteBefore(voice, index, (note) => note.string === modelString(staff, string));
  return tieTo(voice, index, noteOn(staff, voice.beats[index], string), origin, value);
}

/** Un silencio antes del cursor, y de las apoyaturas que tenga. */
export function insertBeat(voice: Voice, index: number, value: NoteValue): ScoreCommand {
  const next = voice.beats[index];
  if (next && isBlank(next)) return writeRest(voice, index, value);
  return new ScoreCommand('Insertar tiempo', voice.bar, () => {
    voice.bar.simileMark = SimileMark.None;
    const beat = new Beat();
    beat.voice = voice;
    setValue(beat, value);
    beat.isEmpty = false;
    voice.beats.splice(firstOf(voice, index), 0, beat);
    reindex(voice);
  });
}

/** Con sus apoyaturas. Un compás nunca se queda sin tiempos: el último se vacía. */
export function removeBeat(beat: Beat): ScoreCommand {
  const { voice } = beat;
  return new ScoreCommand('Borrar tiempo', voice.bar, () => {
    for (const note of [...beat.notes]) beat.removeNote(note);
    const index = voice.beats.indexOf(beat);
    const first = isGrace(beat) ? index : firstOf(voice, index);
    if (voice.beats.length === index - first + 1) {
      const empty = new Beat();
      empty.isEmpty = true;
      voice.beats = [];
      voice.addBeat(empty);
      return;
    }
    voice.beats.splice(first, index - first + 1);
    reindex(voice);
  });
}

/** Lleva la nota a otra cuerda con la misma altura. `null` si no se puede tocar ahí o está ocupada. */
export function moveToString(note: Note, string: number): ScoreCommand | null {
  const staff = staffOf(note.beat.voice);
  const target = modelString(staff, string);
  // La del archivo: la de práctica no se guarda, y con ella la nota quedaría en otra altura.
  const tuning = writtenTuning(staff);
  const open = tuning[string - 1];
  const from = tuning[tuning.length - note.string];
  if (open === undefined || from === undefined) return null;
  const fret = note.fret + from - open;
  if (fret < 0 || noteOn(staff, note.beat, string)) return null;
  return new ScoreCommand('Cambiar de cuerda', note.beat.voice.bar, () => {
    const { beat } = note;
    // El índice por cuerda del tiempo se arma al agregar la nota.
    const { notes } = beat;
    beat.notes = [];
    beat.noteStringLookup.clear();
    repitch(note, () => {
      note.string = target;
      note.fret = fret;
    });
    untie(note);
    if (note.tieDestination) {
      note.tieDestination.tieOrigin = null;
      note.tieDestination = null;
    }
    for (const each of notes) beat.addNote(each);
  });
}

/** La altura escrita en el modelo para una que suena. */
export const pitchOf = (note: Note) => note.realValueWithoutHarmonic;
