import type * as alphaTab from '@coderline/alphatab';
import type { Feel, Key } from '../domain/barMarks';
import type { Meter } from '../domain/metronome';
import * as barMarks from './barMarks';
import type { ScoreCommand } from './commands';

type Bar = alphaTab.model.Bar;

/** Lo que vale para todos los instrumentos desde el compás del cursor. */
export class BarEditor {
  readonly #run: (command: (bar: Bar) => ScoreCommand | null) => void;

  constructor(run: (command: (bar: Bar) => ScoreCommand | null) => void) {
    this.#run = run;
  }

  setMeter(meter: Meter): void {
    this.#run((bar) => barMarks.setMeter(bar, meter));
  }

  /** La tonalidad como suena. */
  setKey(key: Key): void {
    this.#run((bar) => barMarks.setKey(bar, key));
  }

  setFeel(feel: Feel): void {
    this.#run((bar) => barMarks.setFeel(bar, feel));
  }

  setTempo(tempo: number): void {
    this.#run((bar) => barMarks.setTempo(bar, tempo));
  }

  /** Sigue con el que venía. */
  dropTempo(): void {
    this.#run(barMarks.dropTempo);
  }

  setSection(name: string): void {
    this.#run((bar) => barMarks.setSection(bar, name));
  }

  toggleRepeatStart(): void {
    this.#run(barMarks.toggleRepeatStart);
  }

  toggleRepeatEnd(): void {
    this.#run((bar) => barMarks.setRepeats(bar, bar.masterBar.isRepeatEnd ? 0 : 2));
  }

  /** Cuántas veces suena en total lo que termina en este compás. */
  setRepeats(times: number): void {
    this.#run((bar) => barMarks.setRepeats(bar, times));
  }

  toggleEnding(pass: number): void {
    this.#run((bar) => barMarks.toggleEnding(bar, pass));
  }
}
