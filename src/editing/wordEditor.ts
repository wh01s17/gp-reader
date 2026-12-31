import type * as alphaTab from '@coderline/alphatab';
import type { Verse } from '../domain/editing';
import { nameChord } from './chords';
import type { ScoreCommand } from './commands';
import { setText, setVerse } from './words';

type Voice = alphaTab.model.Voice;
type Run = (command: (voice: Voice, index: number) => ScoreCommand | null) => void;

/** Lo que se lee en el tiempo del cursor o bajo su voz, y no suena. */
export class WordEditor {
  readonly #run: Run;

  constructor(run: Run) {
    this.#run = run;
  }

  /** El que se lee sobre el tiempo. Vacío, lo quita. */
  setText(text: string): void {
    this.#run((voice, index) => setText(voice.beats[index], text));
  }

  /** La letra de una estrofa de esta voz, contada desde 0. */
  setVerse(index: number, verse: Verse): void {
    this.#run((voice) => setVerse(voice.bar, voice.index, index, verse));
  }

  /** El nombre del acorde, sin tocar las notas. `null` lo quita. */
  nameChord(name: string | null): void {
    this.#run((voice, index) => nameChord(voice.beats[index], name));
  }
}
