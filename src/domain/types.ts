import type { Meter } from './metronome';

export type TrackKind = 'stringed' | 'pitched' | 'percussion';

export interface TrackView {
  index: number;
  name: string;
  kind: TrackKind;
  /** Instrumento General MIDI que trae la canción, de 0 a 127. */
  program: number;
  /** MIDI de cada cuerda. Índice 0 = cuerda más aguda. */
  tuning: number[];
  /** La que trae el archivo, por si se cambió. */
  writtenTuning: number[];
  capo: number;
  /** Al menos 24, o hasta el traste más alto que usa. Cuenta desde la cejuela, no desde la cejilla. */
  fretCount: number;
  /** Notas más grave y más aguda, en MIDI. `null` si no tiene. */
  range: { low: number; high: number } | null;
  /** Cuántas notas tiene en cada compás. */
  notesPerBar: number[];
  /** Los golpes que usa, en General MIDI. Vacío si no es percusión. */
  hits: number[];
  /** Paneo que trae la canción: 0 izquierda, 0.5 centro, 1 derecha. */
  balance: number;
  /** Otras pistas que comparten su canal MIDI: solo y mute las afectan juntas. */
  sharesChannelWith: number[];
}

export interface ScoreInfo {
  title: string;
  artist: string;
  album: string;
  /** BPM iniciales, sin aplicar la velocidad de práctica. */
  tempo: number;
  barCount: number;
  /** El de cada compás. */
  meters: Meter[];
  /** En orden y sin superponerse. Vacío si la canción no las trae. */
  sections: Section[];
}

/** Compases, ambos incluidos. */
export interface Section extends BarRange {
  name: string;
}

/** Un compás en el orden en que suena: con repeticiones, el mismo sale varias veces. */
export interface PlayedBar {
  barIndex: number;
  start: number;
  end: number;
}

/** Compases, ambos incluidos y contados desde 0. */
export interface BarRange {
  start: number;
  end: number;
}

export interface LoopRange extends BarRange {
  /** Ticks desde el inicio de cada compás extremo. El final es exclusivo. */
  offsets?: { start: number; end: number };
}

/** Un compás de un pentagrama. */
export interface BarPlace {
  track: number;
  staff: number;
  bar: number;
}

export interface TrackMix {
  mute: boolean;
  solo: boolean;
  /** De 0 a 1, sobre el volumen que trae la canción. */
  volume: number;
  /** Como `TrackView.balance`. `null` deja el de la canción. */
  balance: number | null;
  /** Instrumento General MIDI. `null` deja los de la canción. */
  program: number | null;
  /** Semitonos sobre lo escrito, sin contar los de la canción. */
  transpose: number;
  /** `null` deja la afinación del archivo. */
  tuning: number[] | null;
}

/** Como sale del archivo. */
export const NEW_MIX: Readonly<TrackMix> = {
  mute: false,
  solo: false,
  volume: 1,
  balance: null,
  program: null,
  transpose: 0,
  tuning: null,
};

export interface ActiveNote {
  /** 1 = cuerda más aguda (convención de guitarrista). `null` si no hay cuerdas. */
  string: number | null;
  /** Posición física: traste de la tablatura más la cejilla. */
  fret: number | null;
  /** Altura MIDI que suena, con cejilla y armónicos. */
  midi: number;
  isDead: boolean;
}

/** Lo que muestran el mástil y el teclado en un momento dado. */
export interface InstrumentView {
  current: ActiveNote[];
  /** Las de `current` que se tocan justo ahora: ni ligadas ni sonando desde antes. */
  struck: ActiveNote[];
  /** Las próximas notas, saltando silencios. */
  next: ActiveNote[];
  /** Todas las del compás, sin repetir. */
  bar: ActiveNote[];
}

export type LoadErrorKind = 'unsupported-format' | 'corrupt-file' | 'soundfont' | 'unknown';

export class LoadError extends Error {
  constructor(
    readonly kind: LoadErrorKind,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'LoadError';
  }
}

export interface TrainerConfig {
  /** Multiplicadores de velocidad, de 0.25 a 2. */
  from: number;
  to: number;
  step: number;
  /** Vueltas del bucle antes de cada subida. */
  lapsPerStep: number;
}
