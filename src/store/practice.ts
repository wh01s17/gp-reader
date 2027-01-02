import { defineStore } from 'pinia';
import type { EditState, WrongBar } from '../domain/editing';
import type { ScaleChoice } from '../domain/scales';
import type { SoundBank } from '../domain/soundBank';
import type { TabView } from '../domain/tabs';
import { DEFAULT_TRAINER } from '../domain/trainer';
import type {
  BarPlace,
  BarRange,
  LoopRange,
  ScoreInfo,
  TrackMix,
  TrackView,
  TrainerConfig,
} from '../domain/types';
import { DEFAULT_PREFERENCES, type Preferences } from '../storage/preferences';

interface PracticeState extends Preferences {
  tabs: TabView[];
  /** La que se ve y suena. */
  tab: string | null;
  /** La canción de la biblioteca. `null` en un fragmento: sus ajustes no se guardan. */
  songId: string | null;
  /** Menú de compases abierto: sobre qué tramo y en qué punto de la ventana. */
  barMenu: { range: BarRange; x: number; y: number; at: BarPlace } | null;
  /** «2 compases de Guitarra»: lo copiado. Sirve también en otra canción. */
  clip: string | null;
  info: ScoreInfo | null;
  tracks: TrackView[];
  mixes: TrackMix[];
  /** Semitonos de toda la canción, sobre lo escrito. */
  transpose: number;
  /** Pista activa: la de los atajos y las flechas. */
  track: number;
  /** Pistas dibujadas en la hoja. Siempre incluye la activa. */
  shown: number[];
  /** Todos los instrumentos juntos, como en una partitura de orquesta. */
  orchestra: boolean;
  /** Se agregaron, quitaron o movieron pistas: la mezcla ya no calza con la del archivo. */
  arranged: boolean;

  /** Si el navegador está a pantalla completa. */
  fullScreen: boolean;
  /** Afinador abierto. */
  tuner: boolean;
  loading: boolean;
  ready: boolean;
  playing: boolean;
  /** `false` cuando el usuario desplazó la hoja a mano durante la reproducción. */
  following: boolean;
  error: string | null;

  speed: number;
  /** BPM del compás actual, sin aplicar la velocidad. */
  tempo: number;
  bar: number;
  loop: LoopRange | null;
  /** Marcada en el mástil y el teclado. */
  scale: ScaleChoice | null;
  loopOn: boolean;
  trainer: TrainerConfig;
  trainerOn: boolean;
  laps: number;
  /** Banco de sonidos propio. `null` con el incluido. */
  bank: SoundBank | null;
  bankLoading: boolean;
  /** Qué pasó con el último banco elegido. */
  bankMessage: string | null;
  /** Los teclados MIDI conectados. `null` si no se usan. */
  midiKeyboards: string[] | null;
  /** Por qué no se pudieron usar. */
  midiMessage: string | null;
  /** La grabación que suena con la canción a la vista. */
  recording: { name: string; synced: boolean } | null;
  /** Marcando los compases de la grabación. */
  syncing: boolean;
  /** Avance de 0 a 1 mientras se exporta audio. */
  exporting: number | null;

  /** Modo edición. */
  editing: boolean;
  /** Cursor e historial. `null` hasta que carga el editor. */
  edit: EditState | null;
  /** La canción a la vista tiene cambios sobre su archivo. */
  edited: boolean;
  /** En qué va la copia de los cambios en este navegador. */
  draft: 'pending' | 'saved' | 'failed' | null;
  /** Qué pasó al guardar el archivo. */
  /** Compases a la vista que no calzan con su cifra. Solo en canciones que se editan o se editaron. */
  wrongBars: WrongBar[];
  saveMessage: string | null;
}

/** Solo datos serializables. El Score y la API de alphaTab nunca entran aquí. */
export const usePracticeStore = defineStore('practice', {
  state: (): PracticeState => ({
    ...DEFAULT_PREFERENCES,
    tabs: [],
    tab: null,
    songId: null,
    barMenu: null,
    clip: null,
    info: null,
    tracks: [],
    mixes: [],
    transpose: 0,
    track: 0,
    shown: [0],
    orchestra: false,
    arranged: false,
    fullScreen: false,
    tuner: false,
    loading: false,
    ready: false,
    playing: false,
    following: true,
    error: null,
    speed: 1,
    tempo: 120,
    bar: 0,
    loop: null,
    scale: null,
    loopOn: false,
    trainer: { ...DEFAULT_TRAINER },
    trainerOn: false,
    laps: 0,
    bank: null,
    bankLoading: false,
    bankMessage: null,
    midiKeyboards: null,
    midiMessage: null,
    recording: null,
    syncing: false,
    exporting: null,
    editing: false,
    edit: null,
    edited: false,
    draft: null,
    wrongBars: [],
    saveMessage: null,
  }),
  getters: {
    /** Muchos archivos no traen título: entonces vale el nombre con que se abrieron. */
    songTitle: (state): string =>
      state.info?.title || state.tabs.find(({ id }) => id === state.tab)?.title || 'Sin título',
    /** Lo que se ve en la hoja: la vista de orquesta recuerda lo suyo aparte. */
    sheetNotation: (state) => (state.orchestra ? state.orchestraNotation : state.notation),
    sheetZoom: (state) => (state.orchestra ? state.orchestraZoom : state.zoom),
  },
});
