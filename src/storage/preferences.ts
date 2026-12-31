import { KEYBOARD_STYLES, type KeyboardStyle } from '../domain/keyboardFinish';
import { LAYOUT_IDS, type LayoutId } from '../domain/layout';
import { type Accents, readAccents, readSubdivision, type Subdivision } from '../domain/metronome';
import { NECK_STYLES, type NeckStyle } from '../domain/neckFinish';
import {
  MUSIC_FONTS,
  NOTE_SPACINGS,
  type SheetStyle,
  TAB_DIGITS,
  TAB_RHYTHMS,
} from '../domain/sheetStyle';
import { THEME_IDS, type ThemeId } from '../domain/themes';
import { clampUiSize, clampVolume, clampZoom, type Notation } from '../domain/view';

export type NoteScope = 'beat' | 'bar' | 'next';
/** Solo Archivo y Ajustes, o además un menú por tema, como en un programa de escritorio. */
export type MenuBarStyle = 'simple' | 'classic';
export type NoteNames = 'none' | 'sounding' | 'all';

/** Lo que vale para todas las canciones. */
export interface Preferences extends SheetStyle {
  theme: ThemeId;
  notation: Notation;
  zoom: number;
  /** Lo mismo en la vista de orquesta, donde hay que ver muchos pentagramas. */
  orchestraNotation: Notation;
  orchestraZoom: number;
  /** Tamaño de toda la interfaz, sobre el normal. No se aplica en un teléfono. */
  uiSize: number;
  /** Todos los compases en una sola línea horizontal. */
  singleLine: boolean;
  /** Los signos de repetir compases, o las notas que repiten. */
  repeatSigns: boolean;
  /** No cambia nada en un teléfono: ahí no cabe otra. */
  menuBar: MenuBarStyle;
  /** En el teléfono el panel se abre aparte sobre la hoja. */
  sidebar: boolean;
  metronome: boolean;
  /** Clics por pulso. */
  subdivision: Subdivision;
  /** Solo los compases con acentos distintos de los habituales. */
  accents: Accents;
  countIn: boolean;
  /** Volumen de todas las pistas juntas, sin el metrónomo. */
  songVolume: number;
  /** Volumen de la grabación que se puso a la canción. */
  recordingVolume: number;
  /** Volumen del metrónomo y de la cuenta previa. */
  clickVolume: number;
  masterVolume: number;
  /** Rejilla de pistas por compases sobre la barra de posición. */
  map: boolean;
  neck: boolean;
  keyboard: boolean;
  /** Dónde van el mástil y el teclado respecto de la hoja. */
  layout: LayoutId;
  /** Parte del ancho para el mástil cuando comparten fila. */
  rowSplit: number;
  /** Madera y marcas del mástil. */
  neckStyle: NeckStyle;
  /** Las cuerdas del mástil vibran con cada nota. */
  neckMotion: boolean;
  keyboardStyle: KeyboardStyle;
  /** Las teclas bajan con cada nota. */
  keyboardMotion: boolean;
  /** Escribir con un teclado MIDI conectado. */
  midiInput: boolean;
  /** Tamaño de cada uno; 1 es el normal. */
  neckScale: number;
  keyboardScale: number;
  /** Además de lo que suena: nada, el resto del compás o la nota siguiente. */
  noteScope: NoteScope;
  noteNames: NoteNames;
  /** Do Re Mi en vez de C D E. */
  latinNames: boolean;
  /** Nombre y digitación del acorde que suena. */
  chord: boolean;
  /** Con una escala elegida, intervalos en vez de nombres. */
  intervals: boolean;
  leftHanded: boolean;
  /** El teclado muestra solo las octavas que usa la pista. */
  fitKeyboard: boolean;
}

export const DEFAULT_PREFERENCES: Readonly<Preferences> = {
  theme: 'tokyo-night',
  notation: 'tab',
  zoom: 1,
  orchestraNotation: 'score',
  orchestraZoom: 0.7,
  uiSize: 1,
  singleLine: false,
  repeatSigns: true,
  musicFont: 'bravura',
  tabDigits: 'plain',
  tabRhythm: 'auto',
  noteSpacing: 'normal',
  menuBar: 'simple',
  sidebar: true,
  metronome: false,
  subdivision: 1,
  accents: {},
  countIn: false,
  songVolume: 1,
  recordingVolume: 1,
  clickVolume: 0.7,
  masterVolume: 1,
  map: false,
  // En un teléfono no cabe junto a la hoja y la velocidad.
  neck: !globalThis.matchMedia?.('(max-width: 760px), (max-height: 430px)').matches,
  keyboard: false,
  layout: 'neck-top',
  rowSplit: 0.6,
  neckStyle: 'theme',
  neckMotion: true,
  keyboardStyle: 'theme',
  keyboardMotion: true,
  midiInput: false,
  neckScale: 1,
  keyboardScale: 1,
  noteScope: 'beat',
  noteNames: 'sounding',
  latinNames: false,
  chord: false,
  intervals: false,
  leftHanded: false,
  fitKeyboard: false,
};

export const clampScale = (scale: number) =>
  Number.isFinite(scale) ? Math.min(2, Math.max(0.7, scale)) : 1;

const KEY = 'gp-reader:preferences';
const CHOICES: { [K in keyof Preferences]?: readonly Preferences[K][] } = {
  theme: THEME_IDS,
  layout: LAYOUT_IDS,
  neckStyle: NECK_STYLES,
  keyboardStyle: KEYBOARD_STYLES,
  notation: ['tab', 'score', 'both'],
  orchestraNotation: ['tab', 'score', 'both'],
  menuBar: ['simple', 'classic'],
  noteScope: ['beat', 'bar', 'next'],
  noteNames: ['none', 'sounding', 'all'],
  musicFont: MUSIC_FONTS,
  tabDigits: TAB_DIGITS,
  tabRhythm: TAB_RHYTHMS,
  noteSpacing: NOTE_SPACINGS,
};
const CLAMPS: { [K in keyof Preferences]?: (value: number) => number } = {
  zoom: clampZoom,
  orchestraZoom: clampZoom,
  uiSize: clampUiSize,
  songVolume: clampVolume,
  recordingVolume: clampVolume,
  clickVolume: clampVolume,
  masterVolume: clampVolume,
  neckScale: clampScale,
  keyboardScale: clampScale,
  rowSplit: clampVolume,
};
const KEYS = Object.keys(DEFAULT_PREFERENCES) as (keyof Preferences)[];

/** El valor guardado si sirve; si no, el de siempre. */
function repair(key: keyof Preferences, value: unknown): unknown {
  if (key === 'accents') return readAccents(value);
  if (key === 'subdivision') return readSubdivision(value);
  const fallback = DEFAULT_PREFERENCES[key];
  if (typeof value !== typeof fallback) return fallback;
  if (typeof value === 'number') return CLAMPS[key]?.(value) ?? value;
  const choices = CHOICES[key] as readonly unknown[] | undefined;
  return !choices || choices.includes(value) ? value : fallback;
}

export function readPreferences(): Preferences {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, unknown>;
    // Antes de la 1.2 compartían tamaño.
    raw.neckScale ??= raw.instrumentScale;
    raw.keyboardScale ??= raw.instrumentScale;
    // Antes de la 1.5 cada uno tenía su posición.
    if (raw.neckPosition === 'bottom')
      raw.layout ??= raw.keyboardPosition === 'top' ? 'neck-bottom' : 'stack-bottom';
    else if (raw.keyboardPosition === 'top') raw.layout ??= 'stack-top';
    return Object.fromEntries(
      KEYS.map((key) => [key, repair(key, raw[key])]),
    ) as unknown as Preferences;
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

/** Acepta el store entero y guarda solo las preferencias. */
export function writePreferences(source: Preferences): void {
  try {
    // Sin pasar `KEYS` a `stringify`: también filtraría lo de adentro de `accents`.
    const kept = Object.fromEntries(KEYS.map((key) => [key, source[key]]));
    localStorage.setItem(KEY, JSON.stringify(kept));
  } catch {
    // Sin espacio o en modo privado: solo no se recuerda.
  }
}
