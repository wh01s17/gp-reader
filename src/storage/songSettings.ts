import { readScale, type ScaleChoice } from '../domain/scales';
import { clampSpeed } from '../domain/speed';
import { normalizeTrainer } from '../domain/trainer';
import { clampTranspose } from '../domain/transpose';
import type { LoopRange, TrainerConfig } from '../domain/types';
import { clampVolume } from '../domain/view';

export interface SongSettings {
  speed: number;
  track: number;
  /** Pistas dibujadas en la hoja. */
  shown: number[];
  /** Todos los instrumentos juntos, como en una partitura de orquesta. */
  orchestra: boolean;
  /** Las listas por pista siguen el orden de la canción editada y no el del archivo. */
  arranged: boolean;
  bar: number;
  loop: LoopRange | null;
  loopOn: boolean;
  scale: ScaleChoice | null;
  trainer: TrainerConfig;
  /** Volumen de cada pista. Solo y mute no se guardan: abrir una canción muda desconcierta. */
  volumes: number[];
  /** Paneo de cada pista; `null` deja el de la canción. */
  balances: (number | null)[];
  /** Instrumento de cada pista; `null` deja el de la canción. */
  programs: (number | null)[];
  /** Semitonos de la canción y, aparte, de cada pista. */
  transpose: number;
  transposes: number[];
  /** Afinación de cada pista; `null` deja la del archivo. */
  tunings: (number[] | null)[];
}

const key = (songId: string) => `gp-reader:song:${songId}`;
/** Los números MIDI, de instrumento o de nota, van de 0 a 127. */
const isMidi = (n: unknown): n is number =>
  Number.isInteger(n) && (n as number) >= 0 && (n as number) < 128;
const isBar = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

export function readSongSettings(songId: string): Partial<SongSettings> {
  try {
    const raw = JSON.parse(localStorage.getItem(key(songId)) ?? '{}') as Partial<SongSettings>;
    const loop = raw.loop && isBar(raw.loop.start) && isBar(raw.loop.end) ? raw.loop : null;
    return {
      ...(typeof raw.speed === 'number' && { speed: clampSpeed(raw.speed) }),
      ...(isBar(raw.track) && { track: raw.track }),
      ...(Array.isArray(raw.shown) && { shown: raw.shown.filter(isBar) }),
      ...(isBar(raw.bar) && { bar: raw.bar }),
      loop,
      loopOn: Boolean(raw.loopOn && loop),
      orchestra: raw.orchestra === true,
      arranged: raw.arranged === true,
      ...(raw.scale && { scale: readScale(raw.scale) }),
      ...(Array.isArray(raw.volumes) && { volumes: raw.volumes.map(clampVolume) }),
      ...(Array.isArray(raw.balances) && {
        balances: raw.balances.map((b) => (typeof b === 'number' ? clampVolume(b) : null)),
      }),
      ...(Array.isArray(raw.programs) && {
        programs: raw.programs.map((p) => (isMidi(p) ? p : null)),
      }),
      ...(raw.transpose !== undefined && { transpose: clampTranspose(raw.transpose) }),
      ...(Array.isArray(raw.transposes) && { transposes: raw.transposes.map(clampTranspose) }),
      ...(Array.isArray(raw.tunings) && {
        tunings: raw.tunings.map((t) => (Array.isArray(t) && t.every(isMidi) ? t : null)),
      }),
      ...(raw.trainer && { trainer: normalizeTrainer(raw.trainer) }),
    };
  } catch {
    return {};
  }
}

export function writeSongSettings(songId: string, settings: SongSettings): void {
  try {
    localStorage.setItem(key(songId), JSON.stringify(settings));
  } catch {
    // Sin espacio o en modo privado: practicar sigue funcionando, solo no se recuerda.
  }
}

/** Los borra y devuelve cómo reponerlos. */
export function takeSongSettings(songId: string): () => void {
  try {
    const raw = localStorage.getItem(key(songId));
    localStorage.removeItem(key(songId));
    return () => {
      if (raw !== null) localStorage.setItem(key(songId), raw);
    };
  } catch {
    return () => {};
  }
}
