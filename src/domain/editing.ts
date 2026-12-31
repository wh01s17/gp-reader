import type { BarMarks } from './barMarks';
import type { CurvePoint } from './bend';
import type { EffectId } from './effects';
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
  /** De 0 a 3: melodías independientes en el mismo pentagrama. */
  voice: number;
  /** Igual a la cantidad de tiempos del compás: el lugar libre después del último. */
  beat: number;
  /** 1 = cuerda más aguda. */
  string: number;
  /** En cuál de los dos se escribe: un traste en la tablatura o una altura en el pentagrama. */
  on: 'tab' | 'staff';
  /** Línea o espacio del pentagrama: 0 es la línea de arriba y crece hacia abajo. */
  line: number;
}

/** Cuántas caben en un pentagrama. */
export const VOICES = 4;

/** Un tiempo de la voz del cursor. */
export interface BeatPlace {
  bar: number;
  beat: number;
}

/** De un tiempo a otro, los dos incluidos. */
export interface Span {
  from: BeatPlace;
  to: BeatPlace;
}

/** Qué se transpone. */
export type TransposeScope = 'beats' | 'bars' | 'track' | 'song';

/** «3 tiempos». Vacío si no hay ninguno. */
export const beatsText = (count: number): string =>
  count ? `${count} ${count > 1 ? 'tiempos' : 'tiempo'}` : '';

/** Un clic en la hoja: con la voz en que se escribe y, en cada una de las demás, el tiempo más cercano. */
export interface PickedPlace extends EditCursor {
  /** Si cayó sobre ese tiempo, y no solo cerca. */
  exact: boolean;
  others: { voice: number; beat: number; exact: boolean }[];
}

/** Un compás con más o menos música que la que dice su cifra. En negras. */
export interface WrongBar {
  track: number;
  staff: number;
  bar: number;
  voice: number;
  has: number;
  needs: number;
}

/** Una estrofa: sus sílabas van una por nota desde ese compás. */
export interface Verse {
  text: string;
  startBar: number;
}

/** Cuántas se ofrecen. Un archivo puede traer más. */
export const VERSES = 3;

/** Lo que la interfaz necesita saber de la edición. */
export interface EditState {
  cursor: EditCursor;
  /** El del tiempo bajo el cursor o, si está vacío, el que tendrá lo próximo que se escriba. */
  value: NoteValue;
  isRest: boolean;
  isTied: boolean;
  /** Si el cursor tiene una nota debajo. */
  hasNote: boolean;
  /** Si el tiempo tiene notas, aunque no estén en la cuerda del cursor. */
  hasNotes: boolean;
  /** Los de la nota del cursor o, si no hay, los de todo el acorde. */
  effects: EffectId[];
  /** Los que se pueden poner o quitar ahí. */
  effectsHere: EffectId[];
  dynamic: number | null;
  /** El que se lee sobre el tiempo. `null` si ahí no se puede escribir. */
  text: string | null;
  /** El nombre del acorde escrito sobre el tiempo. Vacío si no tiene. */
  chord: string;
  /** Lo que suena en el tiempo, en MIDI. */
  pitches: number[];
  /** Las estrofas de esa voz del instrumento. */
  verses: Verse[];
  /** La curva del bend de la nota, si tiene. */
  bend: CurvePoint[] | null;
  /** Qué tiempo del compás es, sin contar apoyaturas: el que oye quien toca. */
  step: number;
  isGrace: boolean;
  /** Cuántos tiempos hay elegidos: lo que se haga vale para todos. */
  chosen: number;
  /** Moverse elige: lo mismo que mantener Mayús. */
  choosing: boolean;
  /** Lo copiado, y si se pueden pegar en la pista del cursor. */
  clip: { text: string; fits: boolean } | null;
  /** Lo del compás del cursor. */
  marks: BarMarks;
  /** Las voces con música en ese compás. */
  voices: number[];
  /** La nota de la línea del cursor o la que se escribiría ahí. `null` en la tablatura. */
  spelling: Spelling | null;
  /** Si el instrumento alcanza esa nota. */
  reachable: boolean;
  /** Alteración elegida para la próxima nota. */
  alter: number | null;
  /** Se escriben golpes y no alturas. */
  drums: boolean;
  /** El golpe de la línea del cursor o el que se escribiría ahí, en General MIDI. */
  hit: number | null;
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

const FIGURES = [
  [1, 'negra'],
  [0.5, 'corchea'],
  [0.25, 'semicorchea'],
  [0.125, 'fusa'],
] as const;

/** Una duración contada en la figura más larga que calce: 1,5 negras son 3 corcheas. */
function amount(quarters: number): string {
  for (const [size, name] of FIGURES) {
    const count = Math.round((quarters / size) * 100) / 100;
    if (Number.isInteger(count) && count > 0) return `${count} ${name}${count > 1 ? 's' : ''}`;
  }
  return `${quarters.toLocaleString('es', { maximumFractionDigits: 2 })} negras`;
}

/** Corto, para escribirlo sobre el compás: «falta 1 negra». */
export function missingIn({ has, needs }: Pick<WrongBar, 'has' | 'needs'>): string {
  const text = amount(Math.abs(needs - has));
  const verb = has < needs ? 'falta' : 'sobra';
  return `${verb}${text.startsWith('1 ') ? '' : 'n'} ${text}`;
}

export const describeWrongBar = (wrong: WrongBar): string =>
  `Compás ${wrong.bar + 1}${wrong.voice ? `, voz ${wrong.voice + 1}` : ''}: ${missingIn(wrong)}${wrong.has < wrong.needs ? '. Agrega notas o un silencio' : ''}`;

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
