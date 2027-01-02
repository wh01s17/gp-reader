import type { PickedPlace, WrongBar } from '../domain/editing';
import type { Accents, Subdivision } from '../domain/metronome';
import type { Recording, SyncPoint } from '../domain/recording';
import type { HeardNotes } from '../domain/scaleFinder';
import type { SheetStyle } from '../domain/sheetStyle';
import type { Theme } from '../domain/themes';
import type {
  BarRange,
  InstrumentView,
  LoadError,
  LoopRange,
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
    /** Dónde empezó el compás que suena. */
    barStart: number;
    tempo: number;
  };
  state: 'stopped' | 'playing' | 'paused';
  /** `false` al cambiar de canción; `true` cuando el sintetizador y el MIDI pueden sonar. */
  ready: boolean;
  /** Cambia con cada nota de la pista activa, suene o no, y al mover el cursor en pausa. */
  instrumentView: InstrumentView;
  beatClicked: { barIndex: number; tick: number };
  /** Arrastrando sobre la hoja, y en qué pista se empezó. */
  barsSelected: LoopRange & { track: number };
  loopCompleted: undefined;
  /** En modo edición, un clic en la hoja. No sale `beatClicked`. */
  /** `extend`: con Mayús, elige hasta ahí. */
  editPicked: { place: PickedPlace; extend: boolean };
  /** Se arrastró dentro de un compás. */
  editDragged: { from: PickedPlace; to: PickedPlace };
  /** Con `setBarChecks`, los compases a la vista que tienen música de más o de menos. */
  wrongBars: WrongBar[];
  /** Poco después de editar: los datos de la canción y sus pistas ya cambiados. */
  edited: { info: ScoreInfo; tracks: TrackView[] };
  error: LoadError;
}

/** La canción abierta tal como está, con sus ediciones. Opaca: solo sirve para volver a cargarla. */
export interface KeptScore {
  readonly kept: true;
}

export interface GpFile {
  bytes: Uint8Array<ArrayBuffer>;
  /** Bends y palancas que el formato simplifica. */
  lossyCurves: number;
}

/** Cómo se ve la hoja. */
export interface SheetView {
  /** Con los nombres en el margen y los instrumentos agrupados por familia. */
  orchestra: boolean;
  notation: Notation;
  scale: number;
}

export interface ScoreEngine {
  destroy(): void;

  /** Marca en la hoja los compases a la vista con música de más o de menos, y avisa con `wrongBars`. */
  setBarChecks(on: boolean): void;

  /**
   * Rechaza con LoadError y conserva el documento anterior si el archivo no se puede leer. Con `range`
   * abre solo esos compases, como si fueran una canción completa.
   */
  load(
    data: Uint8Array | KeptScore,
    trackIndexes: number[],
    range?: BarRange | null,
    /** Por pista; `null` deja la del archivo. */
    tunings?: (number[] | null)[],
  ): Promise<{ info: ScoreInfo; tracks: TrackView[] }>;
  /** Ya, o en cuanto termine el dibujo en curso. Al cargar otra canción se olvida lo que espera. */
  whenDrawn(work: () => void): void;
  keep(): KeptScore | null;
  /**
   * La canción como archivo de Guitar Pro 7, sin los ajustes de práctica ni la grabación puesta aquí. Un
   * borrador (`draft`) guarda dónde quedaron sus marcas.
   */
  saveGp(draft?: boolean): GpFile | null;
  /** La grabación que trae el archivo. */
  ownRecording(): Recording | null;
  /** Las marcas como están ahora: al editar se mueven con sus compases. */
  syncPoints(): SyncPoint[];
  /** Suena junto a la canción y marca el tiempo. Conserva el lugar y la reproducción. */
  setRecording(recording: Recording | null): void;
  setRecordingVolume(volume: number): void;
  /** Se agregaron, quitaron o movieron pistas: avisa cuáles hay y muestra esas. */
  arrange(shown: number[]): void;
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
  /** Lo mismo con su pista y su pentagrama. */
  placeFromPoint(clientX: number, clientY: number): PickedPlace | null;
  /** Lo que toca una pista en esos compases, o en toda la canción. */
  heardNotes(track: number, range: BarRange | null): HeardNotes;
  /** Marca compases en la hoja sin cambiar lo que suena. `null` deja a la vista solo el bucle. */
  highlight(range: BarRange | null): void;
  /** Compás que suena en ese momento, contando repeticiones, y dónde empieza. */
  barAt(tick: number): { barIndex: number; start: number };
  /** Vacío hasta que `ready` sea `true`. */
  playedBars(): PlayedBar[];
  ticksOf(range: LoopRange): { start: number; end: number } | null;
  /** Avanza o retrocede una nota de la pista activa o un compás, sin salir del bucle. */
  step(unit: 'beat' | 'bar', direction: 1 | -1): void;
  /** Se aplica en vivo, sin pausar. */
  setSpeed(multiplier: number): void;
  setLoop(range: LoopRange | null): void;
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
  /** Todo de una vez, con un solo dibujo. Sin pistas, vale desde la próxima canción que se cargue. */
  setSheetView(view: SheetView, trackIndexes: number[] | null): void;
  setTheme(theme: Theme): void;
  /** Carga la tipografía si hace falta y redibuja, sin pausar. Si no puede, deja la que había. */
  setSheetStyle(style: SheetStyle): void;
  setZoom(scale: number): void;
  /**
   * Los signos de repetir compases o, sin ellos, las notas que repiten. Con `now` en `false` vale desde la próxima
   * canción que se cargue: deshacer no encontraría las notas de antes.
   */
  setRepeatSigns(on: boolean, now: boolean): void;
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
    range: LoopRange | null,
    onProgress: (fraction: number) => void,
    signal: AbortSignal,
  ): Promise<Blob>;

  on<E extends keyof EngineEvents>(event: E, fn: (payload: EngineEvents[E]) => void): () => void;
}
