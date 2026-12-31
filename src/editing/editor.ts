import type * as alphaTab from '@coderline/alphatab';
import type { Feel, Key } from '../domain/barMarks';
import { type CurvePoint, sameCurve } from '../domain/bend';
import { drumAtLine, drumBeside, drumForKey, drumLineBeside } from '../domain/drums';
import {
  DURATIONS,
  type Duration,
  type EditCursor,
  type EditState,
  FretTyping,
  type NoteValue,
  type PickedPlace,
  positionFor,
  QUARTER,
  stepDuration,
} from '../domain/editing';
import { type Dynamic, type EffectId, isGraceEffect } from '../domain/effects';
import type { Part } from '../domain/ensembles';
import type { Meter } from '../domain/metronome';
import { BOTTOM_LINE, HIGHEST, LOWEST, nearestLine, type Spelling } from '../domain/staff';
import type { BarRange } from '../domain/types';
import type { Notation } from '../domain/view';
import type { EditableEngine, EditContext } from '../engine/editable';
import { isBlank, isShort } from '../engine/fill';
import type { ScoreEngine } from '../engine/types';
import * as barMarks from './barMarks';
import { ensureVoice, insertBar, removeBar } from './bars';
import { type Clip, canPaste, clearBars, clipText, copyBars, pasteBars } from './clipboard';
import { CommandBus } from './commandBus';
import * as commands from './commands';
import * as drums from './drums';
import { bendAt, effectsAt, setBend, setDynamic, toggleEffect } from './effects';
import { firstOf, isGrace } from './grace';
import * as setup from './setup';
import * as staffNotes from './staffNotes';
import { addTrack, moveTrack, removeTrack } from './tracks';

type Bar = alphaTab.model.Bar;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;
type Staff = alphaTab.model.Staff;
type Track = alphaTab.model.Track;
type Voice = alphaTab.model.Voice;

function noteValue(beat: Beat): NoteValue {
  const duration = beat.duration as unknown as Duration;
  const known = DURATIONS.includes(duration);
  return {
    // Las que casi nadie usa (cuadrada, garrapatea) se muestran como la más parecida.
    duration: known ? duration : (duration as number) > 64 ? 64 : 1,
    dots: Math.min(2, beat.dots) as NoteValue['dots'],
    triplet: beat.tupletNumerator === 3 && beat.tupletDenominator === 2,
  };
}

/** Cambiaron las pistas o su orden. Cada una conserva su número aunque se quite y vuelva. */
export interface Arrangement {
  before: number[];
  after: number[];
  /** Dónde quedó el cursor. */
  track: number;
}

const trackIds = new WeakMap<Track, number>();
let lastId = 0;
function idOf(track: Track): number {
  const id = trackIds.get(track) ?? ++lastId;
  trackIds.set(track, id);
  return id;
}

/** Lo que se cambia del instrumento. */
export interface TrackSetup {
  name?: string;
  program?: number;
  tuning?: readonly number[];
  capo?: number;
  /** Qué pasa con lo escrito al cambiar las cuerdas o la cejilla. */
  keep?: setup.Keep;
}

/** Lo copiado. Es de toda la aplicación: se puede pegar en otra canción abierta. */
let clip: Clip | null = null;

/** Líneas adicionales que se recorren antes de pasar al otro pentagrama del piano. */
const BETWEEN = 6;

/** La edición de una canción: su cursor, su historial y lo que hace cada tecla. */
export class Editor {
  readonly #engine: EditableEngine;
  readonly #onChange: (state: EditState) => void;
  readonly #onArrange: (arrangement: Arrangement) => void;
  /** Las pistas como quedaron tras el último cambio. */
  #tracks: Track[] = [];
  readonly #bus = new CommandBus<EditContext, commands.ScoreCommand>();
  readonly #typing = new FretTyping();
  /** Si el último número cambió algo: solo entonces el segundo se suma a ese paso. */
  #typed = false;
  /** Abierta con cambios de otra visita. */
  readonly #fromDraft: boolean;
  #cursor: EditCursor = {
    track: 0,
    staff: 0,
    bar: 0,
    voice: 0,
    beat: 0,
    string: 1,
    on: 'tab',
    line: 4,
  };
  #notation: Notation = 'tab';
  /** Elegida para la próxima nota del pentagrama. */
  #alter: number | null = null;
  #value: NoteValue = { ...QUARTER };

  /** El motor de la aplicación también es editable; nadie más necesita saberlo. */
  constructor(
    engine: ScoreEngine,
    fromDraft: boolean,
    onChange: (state: EditState) => void,
    onArrange: (arrangement: Arrangement) => void,
  ) {
    this.#engine = engine as ScoreEngine & EditableEngine;
    this.#fromDraft = fromDraft;
    this.#onChange = onChange;
    this.#onArrange = onArrange;
  }

  /** Sube con cada cambio a la canción, también al deshacer. */
  version = 0;

  get cursor(): Readonly<EditCursor> {
    return this.#cursor;
  }

  get edited(): boolean {
    return this.#fromDraft || !this.#bus.pristine;
  }

  // Dónde se está.

  get #context(): EditContext {
    const context = this.#engine.editContext();
    if (!context) throw new Error('No open score');
    return context;
  }

  get #staff(): Staff {
    const track = this.#context.score.tracks[this.#cursor.track];
    const staff = track?.staves[this.#cursor.staff] ?? track?.staves[0];
    if (!staff) throw new Error('No staff to edit');
    return staff;
  }

  get #voice(): Voice {
    const voice = this.#staff.bars[this.#cursor.bar]?.voices[this.#cursor.voice];
    if (!voice) throw new Error('No bar to edit');
    return voice;
  }

  get #beat(): Beat | undefined {
    return this.#voice.beats[this.#cursor.beat];
  }

  get #stringed(): boolean {
    return this.#staff.isStringed && !this.#drums;
  }

  /** En la batería cada línea es un tambor o un platillo, no una altura. */
  get #drums(): boolean {
    return this.#staff.isPercussion;
  }

  get #onStaff(): boolean {
    return this.#cursor.on === 'staff';
  }

  /** La de la cuerda o la línea del cursor. */
  get #note(): Note | undefined {
    if (this.#drums) return drums.hitAtLine(this.#beat, this.#cursor.line);
    return this.#onStaff
      ? staffNotes.noteAtLine(this.#beat, this.#cursor.line)
      : commands.noteOn(this.#staff, this.#beat, this.#cursor.string);
  }

  /** Qué nota es o sería la de la línea del cursor. */
  get #spelling(): Spelling {
    const { beat, line } = this.#cursor;
    const note = this.#onStaff ? this.#note : undefined;
    return note
      ? staffNotes.spellingOf(note)
      : staffNotes.spellingAt(this.#voice, beat, line, this.#alter);
  }

  /** Deja el cursor en un lugar que existe. */
  #place(cursor: EditCursor): void {
    const { score, settings } = this.#context;
    const { tracks } = score;
    const clamp = (value: number, last: number) => Math.min(Math.max(0, value), Math.max(0, last));
    const track = clamp(cursor.track, tracks.length - 1);
    const staff = clamp(cursor.staff, (tracks[track]?.staves.length ?? 1) - 1);
    this.#cursor = { ...cursor, track, staff };
    // Un archivo solo trae las voces que usa, y deshacer puede quitar las que se agregaron aquí.
    if (ensureVoice(this.#staff, cursor.voice)) score.finish(settings);
    this.#cursor.bar = clamp(cursor.bar, this.#staff.bars.length - 1);
    this.#cursor.string = clamp(cursor.string - 1, this.#staff.tuning.length - 1) + 1;
    if (!this.#stringed || this.#notation === 'score') this.#cursor.on = 'staff';
    else if (this.#notation === 'tab') this.#cursor.on = 'tab';
    this.#cursor.line = Math.min(Math.max(HIGHEST, cursor.line), LOWEST);
    const { beats } = this.#voice;
    this.#cursor.beat = clamp(cursor.beat, this.#hasFreePlace() ? beats.length : beats.length - 1);
    if (this.#beat && !isBlank(this.#beat)) this.#value = noteValue(this.#beat);
  }

  /** Falta música en el compás, y se puede seguir después del último tiempo. */
  #hasFreePlace(): boolean {
    const last = this.#voice.beats.at(-1);
    return Boolean(last && !isBlank(last)) && isShort(this.#voice);
  }

  // Moverse.

  moveTo(place: Partial<EditCursor>): void {
    this.#typing.reset();
    const before = this.#cursor;
    // En otro pentagrama se parte por la voz principal.
    const elsewhere =
      (place.track ?? before.track) !== before.track ||
      (place.staff ?? before.staff) !== before.staff;
    this.#place({ ...before, ...(elsewhere && { voice: 0 }), ...place });
    const now = this.#cursor;
    const moved = (['track', 'staff', 'bar', 'voice', 'beat'] as const).some(
      (key) => now[key] !== before[key],
    );
    if (moved) this.#alter = null;
    // En otro tiempo, a su nota más cercana. Con una línea pedida, justo ahí.
    if (moved && place.line === undefined) this.#toNearestNote();
    this.publish();
  }

  readonly #lineOf = (note: Note): number =>
    note.isPercussion ? drums.lineOfHit(note) : staffNotes.noteLine(note);

  #toNearestNote(): void {
    const { line } = this.#cursor;
    const lines = this.#beat?.notes.map(this.#lineOf) ?? [];
    this.#cursor.line = lines.sort((a, b) => Math.abs(a - line) - Math.abs(b - line)).at(0) ?? line;
  }

  /** Un clic en la hoja lleva el cursor. En el pentagrama, otro en el mismo lugar escribe la nota. */
  pick({ others, ...place }: PickedPlace): void {
    const { track, staff, bar, beat, on, line } = this.#cursor;
    this.moveTo(place);
    const other = this.#note ? undefined : others.find((each) => this.#noteIn(each));
    if (other) this.moveTo({ ...other, line: place.line });
    const now = this.#cursor;
    const same = now.track === track && now.staff === staff && now.bar === bar && now.beat === beat;
    if (same && on === 'staff' && now.on === 'staff' && now.line === line) this.writeHere();
  }

  /** Si otra voz tiene una nota justo donde está el cursor. */
  #noteIn({ voice, beat }: { voice: number; beat: number }): boolean {
    const found = this.#voice.bar.voices[voice]?.beats[beat];
    const { line, string } = this.#cursor;
    if (this.#onStaff) return Boolean(found?.notes.some((note) => this.#lineOf(note) === line));
    return commands.noteOn(this.#staff, found, string) !== undefined;
  }

  /** Pasa a escribir en otra voz, en el mismo momento del compás. */
  setVoice(voice: number): void {
    const start = this.#beat?.displayStart ?? 0;
    this.moveTo({ voice, beat: 0 });
    const beat = this.#voice.beats.findLastIndex((each) => each.displayStart <= start);
    this.moveTo({ beat: Math.max(0, beat) });
  }

  /** Qué se ve en la hoja: con las dos, se escribe donde esté el cursor. */
  setNotation(notation: Notation): void {
    this.#notation = notation;
    this.#place(this.#cursor);
    this.#toNearestNote();
    this.publish();
  }

  /** Pasa de la tablatura al pentagrama o al revés, en la misma nota. */
  writeOn(on: EditCursor['on']): void {
    const note = this.#note;
    const { length } = this.#staff.tuning;
    if (note && on === 'staff') this.moveTo({ on, line: staffNotes.noteLine(note) });
    else if (note?.isStringed) this.moveTo({ on, string: length - note.string + 1 });
    else {
      this.#toNearestNote();
      this.moveTo({ on });
    }
  }

  /** Lo escrito desde el mástil o el teclado: el cursor del pentagrama va a esa nota. */
  #follow(note: Note | undefined): void {
    if (!this.#onStaff || !note) return;
    this.#cursor.line = this.#lineOf(note);
    this.publish();
  }

  moveBeat(direction: 1 | -1): void {
    const { bar, beat } = this.#cursor;
    const last = this.#voice.beats.length - (this.#hasFreePlace() ? 0 : 1);
    const next = beat + direction;
    if (next >= 0 && next <= last) this.moveTo({ beat: next });
    else if (this.#staff.bars[bar + direction])
      // Hacia atrás, al último tiempo: `#place` lo ajusta.
      this.moveTo({ bar: bar + direction, beat: direction > 0 ? 0 : Number.MAX_SAFE_INTEGER });
    else if (direction > 0) this.#continue();
  }

  moveBar(direction: 1 | -1): void {
    const { bar, beat } = this.#cursor;
    // Como en la reproducción: atrás lleva primero al inicio del compás.
    if (direction < 0 && beat > 0) this.moveTo({ beat: 0 });
    else if (this.#staff.bars[bar + direction]) this.moveTo({ bar: bar + direction, beat: 0 });
    else if (direction > 0) this.#continue();
  }

  /** Avanzar más allá del final sigue la canción, salvo que el último compás aún esté vacío. */
  #continue(): void {
    if (!this.#voice.beats.every(isBlank)) this.addBar();
  }

  /** Hacia abajo, la cuerda más grave o la línea siguiente. Lejos, pasa al pentagrama de al lado. */
  moveUpDown(direction: 1 | -1): void {
    const { string } = this.#cursor;
    const drum = this.#drums ? this.#drumLine(direction) : undefined;
    const line = drum ?? this.#cursor.line + direction;
    const past = this.#onStaff
      ? drum === null || (direction > 0 ? line > BOTTOM_LINE + BETWEEN : line < -BETWEEN)
      : !this.#staff.tuning[string + direction - 1];
    const beside = past && this.#staffBeside(direction);
    if (beside)
      this.moveTo({
        ...beside,
        line: direction > 0 ? -2 : BOTTOM_LINE + 2,
        string: direction > 0 ? 1 : Number.MAX_SAFE_INTEGER,
      });
    else if (drum !== null) this.moveTo(this.#onStaff ? { line } : { string: string + direction });
  }

  /** La próxima con algo que tocar o ya escrito. `null` si no hay más. */
  #drumLine(direction: 1 | -1): number | null {
    const { line } = this.#cursor;
    const lines = (this.#beat?.notes.map(drums.lineOfHit) ?? [])
      .concat(drumLineBeside(line, direction) ?? [])
      .filter((each) => (each - line) * direction > 0)
      .sort((a, b) => (a - b) * direction);
    return lines[0] ?? null;
  }

  /** El otro pentagrama del piano o el del instrumento vecino en la hoja. */
  #staffBeside(direction: 1 | -1): Pick<EditCursor, 'track' | 'staff'> | null {
    const { track, staff } = this.#cursor;
    const { tracks } = this.#context.score;
    if (tracks[track]?.staves[staff + direction]) return { track, staff: staff + direction };
    const shown = this.#engine.shownTracks();
    const next = shown[shown.indexOf(track) + direction];
    const staves = next === undefined ? undefined : tracks[next]?.staves;
    if (next === undefined || !staves) return null;
    return { track: next, staff: direction > 0 ? 0 : staves.length - 1 };
  }

  toStart(): void {
    this.moveTo({ bar: 0, beat: 0 });
  }

  toEnd(): void {
    this.moveTo({ bar: this.#staff.bars.length - 1, beat: 0 });
  }

  // Escribir.

  #run(command: commands.ScoreCommand | null, join = false): boolean {
    if (!command) return false;
    command.place = { ...this.#cursor };
    if (!this.#bus.run(command, this.#context, join)) return false;
    this.#changed(command);
    return true;
  }

  /** `track`: dónde estaba el cursor antes del cambio. */
  #changed(
    { bar, movesBars, changesTracks }: commands.ScoreCommand,
    track = this.#cursor.track,
  ): void {
    this.version++;
    if (!this.#arrange(track)) {
      this.#place(this.#cursor);
      // La nota anterior puede enlazarse con la que cambió.
      this.#engine.refresh(
        movesBars || changesTracks ? null : Math.max(0, bar.index - 1),
        changesTracks,
      );
    }
    this.publish();
  }

  /** Si hay otras pistas u otro orden, el cursor va a la que llegó o sigue en la suya. */
  #arrange(track: number): boolean {
    const { tracks } = this.#context.score;
    const before = this.#tracks;
    if (tracks.length === before.length && tracks.every((t, i) => t === before[i])) return false;
    this.#tracks = [...tracks];
    const arrived = tracks.findIndex((t) => !before.includes(t));
    const held = before[track];
    const same = held ? tracks.indexOf(held) : -1;
    const next = arrived >= 0 ? arrived : same >= 0 ? same : track;
    this.#place({ ...this.#cursor, track: next, staff: next === track ? this.#cursor.staff : 0 });
    this.#toNearestNote();
    this.#onArrange({
      before: before.map(idOf),
      after: tracks.map(idOf),
      track: this.#cursor.track,
    });
    return true;
  }

  #hear(): void {
    if (this.#beat) this.#engine.hear(this.#beat);
  }

  typeDigit(digit: number, now: number): void {
    if (this.#drums) {
      const piece = drumForKey(String(digit));
      if (piece) this.writeHit(piece.midi);
      return;
    }
    // Un número es un traste: con solo partitura no se vería dónde queda.
    if (!this.#stringed || this.#notation === 'score') return;
    if (this.#onStaff) this.writeOn('tab');
    const { track, staff, bar, beat, string } = this.#cursor;
    const { fret, joined } = this.#typing.type(
      digit,
      [track, staff, bar, beat, string].join(),
      now,
    );
    const command = commands.writeFret(this.#voice, beat, string, fret, this.#value);
    this.#typed = this.#run(command, joined && this.#typed);
    this.#hear();
  }

  /** Desde el mástil: escribe esa nota o, si ya está, la quita. */
  writeFret(string: number, fret: number): void {
    if (!this.#stringed) return;
    this.#typing.reset();
    this.#place({ ...this.#cursor, string });
    const written = () => commands.noteOn(this.#staff, this.#beat, string);
    const note = written();
    if (note?.fret === fret && !note.isTieDestination) {
      this.#run(commands.removeNote(note));
      return;
    }
    this.#run(commands.writeFret(this.#voice, this.#cursor.beat, string, fret, this.#value));
    this.#follow(written());
    this.#hear();
  }

  /** Un golpe de la batería: lo escribe junto a los del tiempo o, si ya está, lo quita. */
  writeHit(midi: number): void {
    if (!this.#drums) return;
    this.#typing.reset();
    this.#run(drums.toggleHit(this.#voice, this.#cursor.beat, midi, this.#value));
    this.#follow(this.#beat?.notes.find((note) => drums.midiOfHit(note) === midi));
    this.#hear();
  }

  /** Desde el teclado: escribe esa altura o, si ya está, la quita. */
  writePitch(midi: number): void {
    if (this.#drums) return;
    this.#typing.reset();
    const found = this.#beat?.notes.find((note) => commands.pitchOf(note) === midi);
    if (found) {
      this.#run(commands.removeNote(found));
      return;
    }
    const staff = this.#staff;
    if (this.#stringed) {
      const strings = staff.tuning.length;
      const taken = this.#beat?.notes.map((note) => strings - note.string + 1);
      const { string } = this.#cursor;
      const written = midi + staff.transpositionPitch;
      const place = positionFor(written, [...staff.tuning], staff.capo, string, taken);
      if (place) this.writeFret(place.string, place.fret);
      return;
    }
    this.#run(commands.writePitch(this.#voice, this.#cursor.beat, midi, this.#value));
    this.#follow(this.#beat?.notes.find((note) => commands.pitchOf(note) === midi));
    this.#hear();
  }

  /** Escribe la nota de la línea del cursor, junto a las que haya en el tiempo. */
  writeHere(): void {
    if (!this.#onStaff || this.#note) return;
    if (!this.#drums) this.#writeSpelling(false);
    else if (this.#hit !== null) this.writeHit(this.#hit);
  }

  /** La nota con esa letra (0 es Do) más cercana, en lugar de lo que haya en el tiempo. */
  writeLetter(degree: number): void {
    if (this.#drums) return;
    const clef = this.#voice.bar.clef as unknown as number;
    this.#cursor.line = nearestLine(this.#cursor.line, clef, degree);
    this.#writeSpelling(true);
  }

  #writeSpelling(replace: boolean): void {
    this.#typing.reset();
    const { beat, line } = this.#cursor;
    const spelling = staffNotes.spellingAt(this.#voice, beat, line, this.#alter);
    const command = staffNotes.writeSpelling(this.#voice, beat, spelling, this.#value, replace);
    this.#alter = null;
    if (this.#run(command)) this.#hear();
    else this.publish();
  }

  /** Sostenido, bemol o natural: a la nota del cursor o a la próxima. Otra vez, lo quita. */
  setAlter(alter: number): void {
    if (!this.#onStaff || this.#drums) return;
    const note = this.#note;
    if (!note) {
      this.#alter = this.#alter === alter ? null : alter;
      this.publish();
      return;
    }
    const { step, alter: now } = staffNotes.spellingOf(note);
    this.#respell(note, { step, alter: now === alter ? 0 : alter });
  }

  /**
   * Medio tono arriba (-1) o abajo (1). En la tablatura, a la cuerda de al lado sin cambiar cómo suena. En la
   * batería, al golpe que se escribe al lado.
   */
  shift(direction: 1 | -1): void {
    if (this.#drums) this.#shiftHit(direction);
    else if (!this.#onStaff) this.#shiftString(direction);
    else if (this.#note)
      this.#respell(this.#note, staffNotes.semitone(this.#note, direction > 0 ? -1 : 1));
  }

  /** Los botones de subir y bajar: la nota o, si no hay, el cursor. */
  nudge(direction: 1 | -1): void {
    if (this.#note) this.shift(direction);
    else this.moveUpDown(direction);
  }

  #shiftHit(direction: 1 | -1): void {
    this.#typing.reset();
    const note = this.#note;
    const next = note && drumBeside(drums.midiOfHit(note), direction);
    if (!note || !next || !this.#run(drums.changeHit(note, next.midi))) return;
    this.#follow(note);
    this.#hear();
  }

  #respell(note: Note, spelling: Spelling): void {
    this.#typing.reset();
    if (!this.#run(staffNotes.respell(note, spelling))) return;
    this.#cursor.line = staffNotes.noteLine(note);
    this.publish();
    this.#hear();
  }

  rest(): void {
    this.#typing.reset();
    this.#run(commands.writeRest(this.#voice, this.#cursor.beat, this.#value));
  }

  tie(): void {
    this.#typing.reset();
    // Un golpe no se alarga.
    if (this.#drums) return;
    const { beat, string, line } = this.#cursor;
    const voice = this.#voice;
    if (!this.#onStaff) {
      this.#run(commands.toggleTie(voice, beat, string, this.#value));
      return;
    }
    const note = this.#note;
    const pitch = note && commands.pitchOf(note);
    const origin = commands.noteBefore(voice, beat, (before) =>
      note ? commands.pitchOf(before) === pitch : staffNotes.noteLine(before) === line,
    );
    this.#run(commands.tieTo(voice, beat, note, origin, this.#value));
  }

  deleteNote(): void {
    this.#typing.reset();
    if (this.#note) this.#run(commands.removeNote(this.#note));
  }

  deleteBeat(): void {
    this.#typing.reset();
    const beat = this.#beat;
    if (beat && !(beat.isEmpty && this.#voice.beats.length === 1)) this.#dropping(beat);
  }

  /** Con sus apoyaturas: el cursor queda en lo que venía después. */
  #dropping(beat: Beat): void {
    const { beats } = this.#voice;
    const next = beats[beats.indexOf(beat) + 1];
    if (!this.#run(commands.removeBeat(beat)) || !next) return;
    this.moveTo({ beat: this.#voice.beats.indexOf(next) });
  }

  insertBeat(): void {
    this.#typing.reset();
    const beat = firstOf(this.#voice, this.#cursor.beat);
    if (this.#run(commands.insertBeat(this.#voice, beat, this.#value))) this.moveTo({ beat });
  }

  /** Al final de la canción. */
  addBar(): void {
    const { bar } = this.#voice;
    const index = this.#staff.bars.length;
    if (this.#run(insertBar(bar, index))) this.moveTo({ bar: index, beat: 0 });
  }

  /** Antes del compás del cursor, que queda en el nuevo. */
  insertBar(): void {
    this.#typing.reset();
    const { bar } = this.#voice;
    if (this.#run(insertBar(bar, bar.index))) this.moveTo({ bar: this.#cursor.bar, beat: 0 });
  }

  deleteBar(): void {
    this.#typing.reset();
    if (this.#run(removeBar(this.#voice.bar))) this.moveTo({ beat: 0 });
  }

  // Copiar y pegar compases enteros. Sin rango, el del cursor.

  /** Los de su instrumento o, con `all`, los de todos. */
  copyBars(range: BarRange = this.#here, all = false): void {
    clip = copyBars(this.#context, range, all ? null : this.#staff.track);
    this.publish();
  }

  /** Copia y deja esos compases vacíos. */
  cutBars(range: BarRange = this.#here, all = false): void {
    this.copyBars(range, all);
    this.#run(clearBars(this.#voice.bar, range, all));
  }

  /** Desde el compás del cursor, encima de lo que haya o antes de él en compases nuevos. */
  pasteBars(insert: boolean): void {
    this.#typing.reset();
    if (!clip || !this.#run(pasteBars(this.#voice.bar, clip, insert))) return;
    this.moveTo({ beat: 0 });
  }

  get #here(): BarRange {
    return { start: this.#cursor.bar, end: this.#cursor.bar };
  }

  // Lo que vale para todos los instrumentos desde el compás del cursor.

  setMeter(meter: Meter): void {
    this.#mark((bar) => barMarks.setMeter(bar, meter));
  }

  /** La tonalidad como suena. */
  setKey(key: Key): void {
    this.#mark((bar) => barMarks.setKey(bar, key));
  }

  setFeel(feel: Feel): void {
    this.#mark((bar) => barMarks.setFeel(bar, feel));
  }

  setTempo(tempo: number): void {
    this.#mark((bar) => barMarks.setTempo(bar, tempo));
  }

  /** Sigue con el que venía. */
  dropTempo(): void {
    this.#mark(barMarks.dropTempo);
  }

  toggleRepeatStart(): void {
    this.#mark(barMarks.toggleRepeatStart);
  }

  toggleRepeatEnd(): void {
    this.#mark((bar) => barMarks.setRepeats(bar, bar.masterBar.isRepeatEnd ? 0 : 2));
  }

  /** Cuántas veces suena en total lo que termina en este compás. */
  setRepeats(times: number): void {
    this.#mark((bar) => barMarks.setRepeats(bar, times));
  }

  toggleEnding(pass: number): void {
    this.#mark((bar) => barMarks.toggleEnding(bar, pass));
  }

  #mark(command: (bar: Bar) => commands.ScoreCommand | null): void {
    this.#typing.reset();
    this.#run(command(this.#voice.bar));
  }

  // Instrumentos.

  /** Cómo es el del cursor en el archivo, y no solo al practicar. */
  setUpTrack({ name, program, tuning, capo, keep = 'frets' }: TrackSetup): void {
    this.#typing.reset();
    const { bar } = this.#voice;
    if (name !== undefined) this.#run(setup.setName(bar, name));
    if (program !== undefined) this.#run(setup.setProgram(bar, program));
    if (tuning) this.#run(setup.setTuning(bar, tuning, keep));
    if (capo !== undefined) this.#run(setup.setCapo(bar, capo, keep));
  }

  addTrack(part: Part): void {
    this.#typing.reset();
    this.#run(addTrack(this.#voice.bar, part));
  }

  /** Quita el instrumento del cursor. */
  removeTrack(): void {
    this.#typing.reset();
    this.#run(removeTrack(this.#voice.bar));
  }

  /** -1: más arriba en la partitura. */
  moveTrack(direction: 1 | -1): void {
    this.#typing.reset();
    this.#run(moveTrack(this.#voice.bar, direction));
  }

  /** Cambia el tiempo del cursor. Si está vacío, queda elegido para lo próximo que se escriba. */
  setValue(change: Partial<NoteValue>): void {
    this.#typing.reset();
    this.#value = { ...this.#value, ...change };
    const beat = this.#beat;
    if (beat && !isBlank(beat)) this.#run(commands.changeValue(beat, change));
    else this.publish();
  }

  /** A la nota del cursor o, si no hay, al acorde. Lo quita si ya lo tenía. */
  toggleEffect(id: EffectId): void {
    this.#typing.reset();
    const beat = this.#beat;
    if (!this.#run(toggleEffect(beat, this.#note, id))) return;
    // La apoyatura nueva queda bajo el cursor, para cambiarle el traste. Sin ella, vuelve a su nota.
    if (isGraceEffect(id) && beat && this.#voice.beats.includes(beat) && !isGrace(this.#beat))
      this.moveTo({ beat: this.#voice.beats.indexOf(beat) });
    else if (isGraceEffect(id)) this.#follow(this.#beat?.notes[0]);
    this.#hear();
  }

  /** La curva del bend que ya tiene la nota. */
  setBend(points: readonly CurvePoint[]): void {
    this.#typing.reset();
    const now = bendAt(this.#beat, this.#note);
    if (!now || sameCurve(now, points)) return;
    if (this.#run(setBend(this.#beat, this.#note, points))) this.#hear();
  }

  setDynamic(dynamic: Dynamic): void {
    this.#typing.reset();
    const beat = this.#beat;
    if (beat && this.#run(setDynamic(beat, dynamic))) this.#hear();
  }

  /** 1: más corta. */
  stepDuration(direction: 1 | -1): void {
    this.setValue({ duration: stepDuration(this.#value.duration, direction) });
  }

  toggleDot(): void {
    this.setValue({ dots: this.#value.dots ? 0 : 1 });
  }

  toggleTriplet(): void {
    this.setValue({ triplet: !this.#value.triplet });
  }

  #shiftString(direction: 1 | -1): void {
    this.#typing.reset();
    const string = this.#cursor.string + direction;
    if (!this.#stringed || !this.#note) return;
    if (this.#run(commands.moveToString(this.#note, string))) this.moveTo({ string });
  }

  undo(): void {
    this.#travel(this.#bus.nextUndo, () => this.#bus.undo(this.#context));
  }

  redo(): void {
    this.#travel(this.#bus.nextRedo, () => this.#bus.redo(this.#context));
  }

  #travel(command: commands.ScoreCommand | undefined, go: () => void): void {
    if (!command) return;
    this.#typing.reset();
    const { track } = this.#cursor;
    go();
    if (command.place) this.#cursor = command.place;
    this.#changed(command, track);
  }

  /** Desde aquí se cuenta lo que `discard` quita. */
  enter(notation: Notation): void {
    this.#notation = notation;
    this.#tracks = [...this.#context.score.tracks];
    this.#bus.mark();
    this.#place(this.#cursor);
    this.#toNearestNote();
  }

  /** Quita lo hecho desde `enter`. */
  discard(): void {
    if (!this.#bus.changedSinceMark) return;
    this.#bus.rollback(this.#context);
    this.version++;
    if (!this.#arrange(this.#cursor.track)) {
      this.#place(this.#cursor);
      this.#engine.refresh(0, true);
    }
    this.publish();
  }

  /** Quita el cursor de la hoja. El historial queda. */
  leave(): void {
    this.#typing.reset();
    this.#engine.showEditCursor(null);
  }

  #isReachable(): boolean {
    if (this.#drums) return this.#hit !== null;
    if (!this.#onStaff || this.#note) return true;
    return staffNotes.canPlay(this.#voice, this.#cursor.beat, this.#spelling);
  }

  /** El golpe del cursor o el que se escribiría ahí. */
  get #hit(): number | null {
    if (!this.#drums) return null;
    const note = this.#note;
    return note ? drums.midiOfHit(note) : (drumAtLine(this.#cursor.line)?.midi ?? null);
  }

  /** Avisa cómo quedó todo y lo muestra en la hoja. */
  publish(): void {
    this.#engine.showEditCursor(this.#cursor);
    const beat = this.#beat;
    const { on, available } = effectsAt(beat, this.#note);
    this.#onChange({
      cursor: { ...this.#cursor },
      value: { ...this.#value },
      isRest: Boolean(beat && !isBlank(beat) && !beat.notes.length),
      spelling: this.#onStaff && !this.#drums ? this.#spelling : null,
      reachable: this.#isReachable(),
      alter: this.#alter,
      isTied: Boolean(this.#note?.isTieDestination),
      hasNote: Boolean(this.#note),
      hasNotes: Boolean(beat?.notes.length),
      effects: on,
      effectsHere: available,
      dynamic: beat?.notes.length ? beat.dynamics : null,
      bend: bendAt(beat, this.#note),
      step:
        this.#voice.beats.slice(0, this.#cursor.beat).filter((each) => !isGrace(each)).length + 1,
      isGrace: isGrace(beat),
      clip: clip && { text: clipText(clip), fits: canPaste(clip, this.#voice.bar) },
      marks: barMarks.marksOf(this.#voice.bar),
      voices: this.#voice.bar.voices
        .filter((each) => !each.beats.every(isBlank))
        .map((v) => v.index),
      drums: this.#drums,
      hit: this.#hit,
      edited: this.edited,
      changed: this.#bus.changedSinceMark,
      undoLabel: this.#bus.nextUndo?.label ?? null,
      redoLabel: this.#bus.nextRedo?.label ?? null,
    });
  }
}
