import { clampSpeed } from './speed';
import type { TrainerConfig } from './types';

export const DEFAULT_TRAINER: TrainerConfig = { from: 0.6, to: 1, step: 0.05, lapsPerStep: 2 };

/** Corrige valores imposibles: rango invertido, pasos nulos o vueltas a medias. */
export function normalizeTrainer(config: TrainerConfig): TrainerConfig {
  const from = clampSpeed(config.from);
  return {
    from,
    to: Math.max(from, clampSpeed(config.to)),
    step: Math.min(0.5, Math.max(0.01, Math.round((config.step || 0) * 100) / 100)),
    lapsPerStep: Math.min(99, Math.max(1, Math.round(config.lapsPerStep || 1))),
  };
}

export function speedAfterLaps(config: TrainerConfig, laps: number): number {
  const steps = Math.floor(laps / config.lapsPerStep);
  return clampSpeed(Math.min(config.to, config.from + steps * config.step));
}
