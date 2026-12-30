import { clampSpeed } from '../domain/speed';
import { normalizeTrainer } from '../domain/trainer';
import type { BarRange, TrainerConfig } from '../domain/types';

export interface SongSettings {
  speed: number;
  track: number;
  bar: number;
  loop: BarRange | null;
  loopOn: boolean;
  trainer: TrainerConfig;
}

const key = (songId: string) => `gp-reader:song:${songId}`;
const isBar = (n: unknown): n is number => Number.isInteger(n) && (n as number) >= 0;

export function readSongSettings(songId: string): Partial<SongSettings> {
  try {
    const raw = JSON.parse(localStorage.getItem(key(songId)) ?? '{}') as Partial<SongSettings>;
    const loop = raw.loop && isBar(raw.loop.start) && isBar(raw.loop.end) ? raw.loop : null;
    return {
      ...(typeof raw.speed === 'number' && { speed: clampSpeed(raw.speed) }),
      ...(isBar(raw.track) && { track: raw.track }),
      ...(isBar(raw.bar) && { bar: raw.bar }),
      loop,
      loopOn: Boolean(raw.loopOn && loop),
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
