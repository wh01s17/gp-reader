import type { Accents, Subdivision } from '../domain/metronome';
import type { SheetStyle } from '../domain/sheetStyle';
import type { Theme } from '../domain/themes';
import type {
  BarRange,
  InstrumentView,
  LoadError,
  PlayedBar,
  ScoreInfo,
  TrackMix,
  TrackView,
} from '../domain/types';
import type { Notation } from '../domain/view';

export interface EngineEvents {
  /** Varias veces por segundo durante la reproducción. Pintar de forma imperativa. */
  position: {
    tick: number;
    endTick: number;
    timeMs: number;
    endMs: number;
    barIndex: number;
    tempo: number;
  };
  state: 'stopped' | 'playing' | 'paused';
  /** `false` al cambiar de canción; `true` cuando el sintetizador y el MIDI pueden sonar. */
  ready: boolean;
  /** Cambia con cada nota de la pista activa, suene o no, y al mover el cursor en pausa. */
  instrumentView: InstrumentView;
  beatClicked: { barIndex: number; tick: number };
  barsSelected: BarRange;
  loopCompleted: undefined;
  error: LoadError;
}

export interface ScoreEngine {
  destroy(): void;

  /**
   * Rechaza con LoadError y conserva el documento anterior si el archivo no se puede leer. Con `range`
   * abre solo esos compases, como si fueran una canción completa.
   */
  load(
    data: Uint8Array,
    trackIndexes: number[],
    range?: BarRange | null,
    /** Por pista; `null` deja la del archivo. */
    tunings?: (number[] | null)[],
  ): Promise<{ info: ScoreInfo; tracks: TrackView[] }>;
  showTracks(indexes: number[]): void;
  /** La pista que siguen `step` y `instrumentView`. */
  setActiveTrack(index: number): void;

  play(): void;
  pause(): void;
  seekTick(tick: number): void;
  seekBar(barIndex: number): void;
  /** Dónde está el cursor. `null` mientras se prepara la canción. */
  currentTick(): number | null;
  /** Compás dibujado en ese punto de la ventana. */
  barFromPoint(clientX: number, clientY: number): number | null;
  /** Marca compases en la hoja sin cambiar lo que suena. `null` deja a la vista solo el bucle. */
  highlight(range: BarRange | null): void;
  /** Compás que suena en ese momento, contando repeticiones, y dónde empieza. */
  barAt(tick: number): { barIndex: number; start: number };
  /** Vacío hasta que `ready` sea `true`. */
  playedBars(): PlayedBar[];
  ticksOf(range: BarRange): { start: number; end: number } | null;
  /** Avanza o retrocede una nota de la pista activa o un compás, sin salir del bucle. */
  step(unit: 'beat' | 'bar', direction: 1 | -1): void;
  /** Se aplica en vivo, sin pausar. */
  setSpeed(multiplier: number): void;
  setLoop(range: BarRange | null): void;
  setTrackMix(index: number, mix: TrackMix): void;
  /** Conserva los trastes, el lugar y la reproducción. Devuelve las pistas con sus alturas nuevas. */
  setTuning(index: number, tuning: number[] | null): TrackView[];
  /** Un banco propio sobre el incluido; `null` lo quita. Si falla, sigue el que había. */
  setSoundBank(bytes: Uint8Array | null): Promise<void>;
  setMasterVolume(volume: number): void;
  /** 0 los apaga. */
  setMetronome(volume: number): void;
  setCountIn(volume: number): void;
  /** Clics por pulso y pulsos acentuados del metrónomo. Conserva el lugar y la reproducción. */
  setClicks(subdivision: Subdivision, accents: Accents): void;

  /** Las pistas sin cuerdas siempre muestran partitura. */
  setNotation(notation: Notation): void;
  setTheme(theme: Theme): void;
  /** Carga la tipografía si hace falta y redibuja, sin pausar. Si no puede, deja la que había. */
  setSheetStyle(style: SheetStyle): void;
  setZoom(scale: number): void;
  /** Todos los compases en una sola línea horizontal. */
  setSingleLine(on: boolean): void;
  /** Si la hoja sigue al cursor durante la reproducción. */
  setFollow(follow: boolean): void;

  /** Requiere un gesto del usuario: abre una ventana. */
  print(): void;
  saveMidi(): void;
  /** Con la mezcla indicada y a la velocidad original. Rechaza con AbortError si se cancela. */
  renderWav(
    mixes: TrackMix[],
    range: BarRange | null,
    onProgress: (fraction: number) => void,
    signal: AbortSignal,
  ): Promise<Blob>;

  on<E extends keyof EngineEvents>(event: E, fn: (payload: EngineEvents[E]) => void): () => void;
}
