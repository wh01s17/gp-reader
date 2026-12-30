import { clampVolume, clampZoom, type Notation } from '../domain/view';

/** Lo que vale para todas las canciones. */
export interface Preferences {
  notation: Notation;
  zoom: number;
  /** Todos los compases en una sola línea horizontal. */
  singleLine: boolean;
  metronome: boolean;
  countIn: boolean;
  /** Volumen del metrónomo y de la cuenta previa. */
  clickVolume: number;
  masterVolume: number;
}

export const DEFAULT_PREFERENCES: Readonly<Preferences> = {
  notation: 'tab',
  zoom: 1,
  singleLine: false,
  metronome: false,
  countIn: false,
  clickVolume: 0.7,
  masterVolume: 1,
};

const KEY = 'gp-reader:preferences';
const NOTATIONS: unknown[] = ['tab', 'score', 'both'] satisfies Notation[];

export function readPreferences(): Preferences {
  const preferences = { ...DEFAULT_PREFERENCES };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Preferences>;
    if (NOTATIONS.includes(raw.notation)) preferences.notation = raw.notation as Notation;
    if (typeof raw.zoom === 'number') preferences.zoom = clampZoom(raw.zoom);
    if (typeof raw.clickVolume === 'number') preferences.clickVolume = clampVolume(raw.clickVolume);
    if (typeof raw.masterVolume === 'number')
      preferences.masterVolume = clampVolume(raw.masterVolume);
    preferences.singleLine = raw.singleLine === true;
    preferences.metronome = raw.metronome === true;
    preferences.countIn = raw.countIn === true;
  } catch {
    // Dato dañado: valen los valores por defecto.
  }
  return preferences;
}

export function writePreferences(preferences: Preferences): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(preferences));
  } catch {
    // Sin espacio o en modo privado: solo no se recuerda.
  }
}
