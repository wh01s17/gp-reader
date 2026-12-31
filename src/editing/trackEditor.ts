import type * as alphaTab from '@coderline/alphatab';
import type { Part } from '../domain/ensembles';
import type { ScoreCommand } from './commands';
import * as setup from './setup';
import { addTrack, moveTrack, removeTrack } from './tracks';

type Bar = alphaTab.model.Bar;

/** Lo que se cambia del instrumento. */
export interface TrackSetup {
  name?: string;
  program?: number;
  tuning?: readonly number[];
  capo?: number;
  /** Qué pasa con lo escrito al cambiar las cuerdas o la cejilla. */
  keep?: setup.Keep;
}

/** Los instrumentos de la canción, desde el del cursor. */
export class TrackEditor {
  readonly #run: (command: (bar: Bar) => ScoreCommand | null) => void;

  constructor(run: (command: (bar: Bar) => ScoreCommand | null) => void) {
    this.#run = run;
  }

  /** Cómo es en el archivo, y no solo al practicar. */
  setUp({ name, program, tuning, capo, keep = 'frets' }: TrackSetup): void {
    if (name !== undefined) this.#run((bar) => setup.setName(bar, name));
    if (program !== undefined) this.#run((bar) => setup.setProgram(bar, program));
    if (tuning) this.#run((bar) => setup.setTuning(bar, tuning, keep));
    if (capo !== undefined) this.#run((bar) => setup.setCapo(bar, capo, keep));
  }

  add(part: Part): void {
    this.#run((bar) => addTrack(bar, part));
  }

  remove(): void {
    this.#run(removeTrack);
  }

  /** -1: más arriba en la partitura. */
  move(direction: 1 | -1): void {
    this.#run((bar) => moveTrack(bar, direction));
  }
}
