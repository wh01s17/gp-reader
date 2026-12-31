import * as alphaTab from '@coderline/alphatab';
import type { NoteValue } from '../domain/editing';
import { fingering, keyAlter, lineOf, midiOf, type Spelling, spell, stepAt } from '../domain/staff';
import { ensureBeat, modelString, repitch, ScoreCommand, staffOf, untie } from './commands';

const { Note, NoteAccidentalMode } = alphaTab.model;
type Bar = alphaTab.model.Bar;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;
type Voice = alphaTab.model.Voice;

/** Escribir y cambiar notas por su lugar en el pentagrama. */

const FORCED: Record<number, alphaTab.model.NoteAccidentalMode> = {
  [-2]: NoteAccidentalMode.ForceDoubleFlat,
  [-1]: NoteAccidentalMode.ForceFlat,
  0: NoteAccidentalMode.ForceNatural,
  1: NoteAccidentalMode.ForceSharp,
  2: NoteAccidentalMode.ForceDoubleSharp,
};
const alterOf = (mode: alphaTab.model.NoteAccidentalMode): number | null =>
  // «Sin alteración» no pide ninguna, y para alphaTab eso equivale a natural.
  mode === NoteAccidentalMode.Default
    ? null
    : Number(Object.entries(FORCED).find(([, forced]) => forced === mode)?.[0] ?? 0);

const fifthsOf = (bar: Bar) => bar.keySignature as unknown as number;
const clefOf = (bar: Bar) => bar.clef as unknown as number;

/** Semitonos entre lo que se escribe y lo que suena: guitarra, clave con octava y 8va. */
function shiftOf(bar: Bar, beat: Beat | undefined): number {
  const octaves = [-24, -12, 0, 12, 24];
  const clef = octaves[bar.clefOttava as unknown as number] ?? 0;
  const line = octaves[(beat?.ottava as unknown as number | undefined) ?? 2] ?? 0;
  return bar.staff.displayTranspositionPitch - clef - line;
}

export const spellingOf = (note: Note): Spelling =>
  spell(note.displayValue, fifthsOf(note.beat.voice.bar), alterOf(note.accidentalMode));

export const noteLine = (note: Note): number =>
  lineOf(spellingOf(note).step, clefOf(note.beat.voice.bar));

export const noteAtLine = (beat: Beat | undefined, line: number): Note | undefined =>
  beat?.notes.find((note) => noteLine(note) === line);

/** Lo que se escribiría en esa línea: vale la alteración anterior del compás o, si no hay, la armadura. */
export function spellingAt(
  voice: Voice,
  index: number,
  line: number,
  alter: number | null = null,
): Spelling {
  const { bar } = voice;
  const step = stepAt(line, clefOf(bar));
  if (alter !== null) return { step, alter };
  const before = voice.beats
    .slice(0, index)
    .flatMap((beat) => beat.notes.map(spellingOf))
    .findLast((spelling) => spelling.step === step);
  return { step, alter: before?.alter ?? keyAlter(fifthsOf(bar), step) };
}

function modeFor(bar: Bar, spelling: Spelling): alphaTab.model.NoteAccidentalMode {
  const usual = spell(midiOf(spelling), fifthsOf(bar));
  return usual.step === spelling.step
    ? NoteAccidentalMode.Default
    : (FORCED[spelling.alter] ?? NoteAccidentalMode.Default);
}

/** La altura en el modelo, sin la transposición de la pista. */
const modelPitch = (voice: Voice, index: number, spelling: Spelling) =>
  midiOf(spelling) + shiftOf(voice.bar, voice.beats[index]) + voice.bar.staff.transpositionPitch;

/** Dónde está la mano: el último traste pisado antes de ese tiempo o, si no hay, cerca de la cejuela. */
function handAt(voice: Voice, index: number): number {
  const before = voice.bar.previousBar?.voices[voice.index]?.beats ?? [];
  const frets = [...before, ...voice.beats.slice(0, index + 1)]
    .flatMap((beat) => beat.notes)
    .filter((note) => note.fret > 0);
  return frets.at(-1)?.fret ?? 2;
}

function placeFor(voice: Voice, index: number, spelling: Spelling, except?: Note) {
  const staff = staffOf(voice);
  const taken = (voice.beats[index]?.notes ?? [])
    .filter((note) => note !== except)
    .map((note) => modelString(staff, note.string));
  const hand = except?.fret || handAt(voice, index);
  return fingering(modelPitch(voice, index, spelling), staff.tuning, staff.capo, hand, taken);
}

/** Si el instrumento tiene esa nota, con las cuerdas que quedan libres. */
export const canPlay = (voice: Voice, index: number, spelling: Spelling): boolean =>
  !staffOf(voice).isStringed || placeFor(voice, index, spelling) !== null;

/** Pone la altura en la nota, en la cuerda que le toca. */
function pitch(note: Note, voice: Voice, midi: number, place: ReturnType<typeof placeFor>): void {
  if (place) {
    note.string = modelString(staffOf(voice), place.string);
    note.fret = place.fret;
    return;
  }
  note.octave = Math.floor(midi / 12);
  note.tone = midi % 12;
}

/** Escribe la nota. `replace` quita las demás del tiempo. `null` si no se puede tocar. */
export function writeSpelling(
  voice: Voice,
  index: number,
  spelling: Spelling,
  value: NoteValue,
  replace: boolean,
): ScoreCommand | null {
  const stringed = staffOf(voice).isStringed;
  const midi = modelPitch(voice, index, spelling);
  const old = replace ? voice.beats[index]?.notes : undefined;
  const place = stringed
    ? old?.length
      ? fingering(midi, staffOf(voice).tuning, staffOf(voice).capo, handAt(voice, index))
      : placeFor(voice, index, spelling)
    : null;
  if ((stringed && !place) || midi < 0 || midi > 127) return null;
  return new ScoreCommand(old?.length ? 'Cambiar nota' : 'Escribir nota', voice.bar, () => {
    const beat = ensureBeat(voice, index, value);
    if (replace) for (const note of [...beat.notes]) beat.removeNote(note);
    const note = new Note();
    pitch(note, voice, midi, place);
    note.accidentalMode = modeFor(voice.bar, spelling);
    beat.addNote(note);
  });
}

/** Cambia la altura de una nota que ya está. `null` si no se puede tocar. */
export function respell(note: Note, spelling: Spelling): ScoreCommand | null {
  const { beat } = note;
  const { voice } = beat;
  const midi = modelPitch(voice, beat.index, spelling);
  const place = note.isStringed ? placeFor(voice, beat.index, spelling, note) : null;
  if ((note.isStringed && !place) || midi < 0 || midi > 127) return null;
  return new ScoreCommand('Cambiar altura', voice.bar, () => {
    // El índice por cuerda del tiempo se arma al agregar la nota.
    const { notes } = beat;
    beat.notes = [];
    beat.noteStringLookup.clear();
    untie(note);
    if (note.isStringed && note.tieDestination) {
      note.tieDestination.tieOrigin = null;
      note.tieDestination = null;
    }
    repitch(note, () => pitch(note, voice, midi, place));
    note.accidentalMode = modeFor(voice.bar, spelling);
    for (const each of notes) beat.addNote(each);
  });
}

/** Un semitono arriba (1) o abajo (-1): subiendo se escriben sostenidos y bajando bemoles. */
export function semitone(note: Note, direction: 1 | -1): Spelling {
  const fifths = fifthsOf(note.beat.voice.bar);
  const value = note.displayValueWithoutBend + direction;
  const usual = spell(value, fifths);
  return usual.alter === keyAlter(fifths, usual.step) || usual.alter === 0
    ? usual
    : spell(value, fifths, direction);
}
