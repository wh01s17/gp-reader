import type { Spelling } from './staff';

/** Figuras de redonda a semifusa: 4 es una negra. */
export const DURATIONS = [1, 2, 4, 8, 16, 32, 64] as const;
export type Duration = (typeof DURATIONS)[number];

export interface NoteValue {
  duration: Duration;
  dots: 0 | 1 | 2;
  /** Tres en el tiempo de dos. */
  triplet: boolean;
}

export const QUARTER: Readonly<NoteValue> = { duration: 4, dots: 0, triplet: false };

export const DURATION_NAMES: Record<Duration, string> = {
  1: 'Redonda',
  2: 'Blanca',
  4: 'Negra',
  8: 'Corchea',
  16: 'Semicorchea',
  32: 'Fusa',
  64: 'Semifusa',
};

/** 1: más corta, como en Guitar Pro. */
export function stepDuration(duration: Duration, direction: 1 | -1): Duration {
  return DURATIONS[DURATIONS.indexOf(duration) + direction] ?? duration;
}

/** Dónde se escribe. */
export interface EditCursor {
  track: number;
  staff: number;
  bar: number;
  /** Igual a la cantidad de tiempos del compás: el lugar libre después del último. */
  beat: number;
  /** 1 = cuerda más aguda. */
  string: number;
  /** En cuál de los dos se escribe: un traste en la tablatura o una altura en el pentagrama. */
  on: 'tab' | 'staff';
  /** Línea o espacio del pentagrama: 0 es la línea de arriba y crece hacia abajo. */
  line: number;
}

/** Un compás con más o menos música que la que dice su cifra. En negras. */
export interface WrongBar {
  bar: number;
  has: number;
  needs: number;
}

/** Lo que la interfaz necesita saber de la edición. */
export interface EditState {
  cursor: EditCursor;
  /** El del tiempo bajo el cursor o, si está vacío, el que tendrá lo próximo que se escriba. */
  value: NoteValue;
  isRest: boolean;
  isTied: boolean;
  /** Si el cursor tiene una nota debajo. */
  hasNote: boolean;
  /** La nota de la línea del cursor o la que se escribiría ahí. `null` en la tablatura. */
  spelling: Spelling | null;
  /** Si el instrumento alcanza esa nota. */
  reachable: boolean;
  /** Alteración elegida para la próxima nota. */
  alter: number | null;
  /** La batería todavía no se edita. */
  locked: boolean;
  wrong: WrongBar[];
  /** Con cambios sobre el archivo original. */
  edited: boolean;
  /** Con cambios desde que se empezó a editar. */
  changed: boolean;
  undoLabel: string | null;
  redoLabel: string | null;
}

export const MAX_FRET = 30;
/** Más despacio, el segundo número es otro traste. */
const DIGIT_PAUSE = 900;

/** Junta dos números seguidos en un traste de dos cifras. */
export class FretTyping {
  #place = '';
  #fret = 0;
  #at = Number.NEGATIVE_INFINITY;

  /** `joined`: el traste corrige al que se acaba de escribir en el mismo lugar. */
  type(digit: number, place: string, now: number): { fret: number; joined: boolean } {
    const both = this.#fret * 10 + digit;
    const joined =
      place === this.#place && this.#fret > 0 && now - this.#at < DIGIT_PAUSE && both <= MAX_FRET;
    this.#fret = joined ? both : digit;
    // Tras la segunda cifra empieza otro traste.
    this.#place = joined ? '' : place;
    this.#at = now;
    return { fret: this.#fret, joined };
  }

  reset(): void {
    this.#place = '';
  }
}

const quarters = (value: number) =>
  value.toLocaleString('es', { maximumFractionDigits: 2, useGrouping: false });

export function describeWrongBar({ bar, has, needs }: WrongBar): string {
  const problem = has < needs ? 'Falta' : 'Sobra';
  return `${problem} música en el compás ${bar + 1}: tiene ${quarters(has)} de ${quarters(needs)} negras`;
}

/**
 * Dónde tocar una altura con cuerdas: en la más cercana a la del cursor. `taken` son las que ya tienen nota.
 * `null` si no se alcanza.
 */
export function positionFor(
  midi: number,
  tuning: number[],
  capo: number,
  near: number,
  taken: number[] = [],
): { string: number; fret: number } | null {
  const options = tuning
    .map((open, i) => ({ string: i + 1, fret: midi - open - capo }))
    .filter(({ string, fret }) => fret >= 0 && fret + capo <= 24 && !taken.includes(string))
    .sort((a, b) => Math.abs(a.string - near) - Math.abs(b.string - near) || a.fret - b.fret);
  return options[0] ?? null;
}
