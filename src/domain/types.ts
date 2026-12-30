export type TrackKind = 'stringed' | 'pitched' | 'percussion';

export interface TrackView {
  index: number;
  name: string;
  kind: TrackKind;
  /** MIDI de cada cuerda. Índice 0 = cuerda más aguda. */
  tuning: number[];
  capo: number;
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
}

/** Compases, ambos incluidos y contados desde 0. */
export interface BarRange {
  start: number;
  end: number;
}

export interface TrackMix {
  mute: boolean;
  solo: boolean;
  /** De 0 a 1, sobre el volumen que trae la canción. */
  volume: number;
  /** Como `TrackView.balance`. `null` deja el de la canción. */
  balance: number | null;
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
