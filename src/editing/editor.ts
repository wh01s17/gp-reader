import type * as alphaTab from '@coderline/alphatab';
import {
  DURATIONS,
  type Duration,
  type EditCursor,
  type EditState,
  FretTyping,
  type NoteValue,
  positionFor,
  QUARTER,
  stepDuration,
} from '../domain/editing';
import type { EditableEngine, EditContext } from '../engine/editable';
import type { ScoreEngine } from '../engine/types';
import { insertBar, removeBar } from './bars';
import { CommandBus } from './commandBus';
import * as commands from './commands';
import { isBlank, isShort, wrongBars } from './fill';

type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;
type Staff = alphaTab.model.Staff;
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

/** La edición de una canción: su cursor, su historial y lo que hace cada tecla. */
export class Editor {
  readonly #engine: EditableEngine;
  readonly #onChange: (state: EditState) => void;
  readonly #bus = new CommandBus<EditContext, commands.ScoreCommand>();
  readonly #typing = new FretTyping();
  /** Si el último número cambió algo: solo entonces el segundo se suma a ese paso. */
  #typed = false;
  /** Abierta con cambios de otra visita. */
  readonly #fromDraft: boolean;
  #cursor: EditCursor = { track: 0, staff: 0, bar: 0, beat: 0, string: 1 };
  #value: NoteValue = { ...QUARTER };

  /** El motor de la aplicación también es editable; nadie más necesita saberlo. */
  constructor(engine: ScoreEngine, fromDraft: boolean, onChange: (state: EditState) => void) {
    this.#engine = engine as ScoreEngine & EditableEngine;
    this.#fromDraft = fromDraft;
    this.#onChange = onChange;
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
    const voice = this.#staff.bars[this.#cursor.bar]?.voices[0];
    if (!voice) throw new Error('No bar to edit');
    return voice;
  }

  get #beat(): Beat | undefined {
    return this.#voice.beats[this.#cursor.beat];
  }

  get #stringed(): boolean {
    return this.#staff.isStringed && !this.#locked;
  }

  get #locked(): boolean {
    return this.#staff.isPercussion;
  }

  /** La de la cuerda del cursor. Sin cuerdas, la última que se escribió en el tiempo. */
  get #note(): Note | undefined {
    return this.#stringed
      ? commands.noteOn(this.#staff, this.#beat, this.#cursor.string)
      : this.#beat?.notes.at(-1);
  }

  /** Deja el cursor en un lugar que existe. */
  #place(cursor: EditCursor): void {
    const { tracks } = this.#context.score;
    const clamp = (value: number, last: number) => Math.min(Math.max(0, value), Math.max(0, last));
    const track = clamp(cursor.track, tracks.length - 1);
    const staff = clamp(cursor.staff, (tracks[track]?.staves.length ?? 1) - 1);
    this.#cursor = { ...cursor, track, staff };
    this.#cursor.bar = clamp(cursor.bar, this.#staff.bars.length - 1);
    this.#cursor.string = clamp(cursor.string - 1, this.#staff.tuning.length - 1) + 1;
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
    this.#place({ ...this.#cursor, ...place });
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

  /** Hacia abajo, la cuerda más grave. Sin cuerdas, el otro pentagrama. */
  moveString(direction: 1 | -1): void {
    if (this.#stringed) this.moveTo({ string: this.#cursor.string + direction });
    else this.moveTo({ staff: this.#cursor.staff + direction });
  }

  toStart(): void {
    this.moveTo({ bar: 0, beat: 0 });
  }

  toEnd(): void {
    this.moveTo({ bar: this.#staff.bars.length - 1, beat: 0 });
  }

  // Escribir.

  #run(command: commands.ScoreCommand | null, join = false): boolean {
    if (!command || this.#locked) return false;
    command.place = { ...this.#cursor };
    if (!this.#bus.run(command, this.#context, join)) return false;
    this.#changed(command);
    return true;
  }

  #changed({ bar, movesBars }: commands.ScoreCommand): void {
    this.version++;
    this.#place(this.#cursor);
    // La nota anterior puede enlazarse con la que cambió.
    this.#engine.refresh(movesBars ? null : Math.max(0, bar.index - 1));
    this.publish();
  }

  #hear(): void {
    if (this.#beat) this.#engine.hear(this.#beat);
  }

  typeDigit(digit: number, now: number): void {
    if (!this.#stringed) return;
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
    const note = this.#note;
    if (note?.fret === fret && !note.isTieDestination) {
      this.#run(commands.removeNote(note));
      return;
    }
    this.#run(commands.writeFret(this.#voice, this.#cursor.beat, string, fret, this.#value));
    this.#hear();
  }

  /** Desde el teclado: escribe esa altura o, si ya está, la quita. */
  writePitch(midi: number): void {
    if (this.#locked) return;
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
    this.#hear();
  }

  rest(): void {
    this.#typing.reset();
    this.#run(commands.writeRest(this.#voice, this.#cursor.beat, this.#value));
  }

  tie(): void {
    if (!this.#stringed) return;
    this.#typing.reset();
    const { beat, string } = this.#cursor;
    this.#run(commands.toggleTie(this.#voice, beat, string, this.#value));
  }

  deleteNote(): void {
    this.#typing.reset();
    if (this.#note) this.#run(commands.removeNote(this.#note));
  }

  deleteBeat(): void {
    this.#typing.reset();
    const beat = this.#beat;
    if (beat && !(beat.isEmpty && this.#voice.beats.length === 1))
      this.#run(commands.removeBeat(beat));
  }

  insertBeat(): void {
    this.#typing.reset();
    this.#run(commands.insertBeat(this.#voice, this.#cursor.beat, this.#value));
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

  /** Cambia el tiempo del cursor. Si está vacío, queda elegido para lo próximo que se escriba. */
  setValue(change: Partial<NoteValue>): void {
    this.#typing.reset();
    this.#value = { ...this.#value, ...change };
    const beat = this.#beat;
    if (beat && !isBlank(beat)) this.#run(commands.changeValue(beat, change));
    else this.publish();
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

  /** Lleva la nota a la cuerda de al lado sin cambiar cómo suena. */
  shiftString(direction: 1 | -1): void {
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
    go();
    if (command.place) this.#cursor = command.place;
    this.#changed(command);
  }

  /** Desde aquí se cuenta lo que `discard` quita. */
  enter(): void {
    this.#bus.mark();
    this.#place(this.#cursor);
  }

  /** Quita lo hecho desde `enter`. */
  discard(): void {
    if (!this.#bus.changedSinceMark) return;
    this.#bus.rollback(this.#context);
    this.version++;
    this.#place(this.#cursor);
    this.#engine.refresh(0);
    this.publish();
  }

  /** Quita el cursor de la hoja. El historial queda. */
  leave(): void {
    this.#typing.reset();
    this.#engine.showEditCursor(null);
  }

  /** Avisa cómo quedó todo y lo muestra en la hoja. */
  publish(): void {
    const wrong = wrongBars(this.#staff);
    this.#engine.showEditCursor(
      this.#cursor,
      wrong.map(({ bar }) => bar),
    );
    const beat = this.#beat;
    this.#onChange({
      cursor: { ...this.#cursor },
      value: { ...this.#value },
      isRest: Boolean(beat && !isBlank(beat) && !beat.notes.length),
      isTied: Boolean(this.#note?.isTieDestination),
      hasNote: Boolean(this.#note),
      locked: this.#locked,
      wrong,
      edited: this.edited,
      changed: this.#bus.changedSinceMark,
      undoLabel: this.#bus.nextUndo?.label ?? null,
      redoLabel: this.#bus.nextRedo?.label ?? null,
    });
  }
}
