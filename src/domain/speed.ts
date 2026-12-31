export const MIN_SPEED = 0.25;
export const MAX_SPEED = 2;
export const SPEED_STEP = 0.05;

/** Redondea a 0,1 % y limita al rango permitido. Más grueso, no se podrían pedir unos BPM exactos. */
export function clampSpeed(speed: number): number {
  if (!Number.isFinite(speed)) return 1;
  return Math.min(MAX_SPEED, Math.max(MIN_SPEED, Math.round(speed * 1000) / 1000));
}

/** Pasa al múltiplo de 5 % siguiente, así 72 % sube a 75 % y baja a 70 %. */
export function stepSpeed(speed: number, direction: 1 | -1): number {
  const percent = Math.round(speed * 1000) / 10;
  const step = SPEED_STEP * 100;
  const next =
    direction > 0
      ? Math.floor(percent / step) * step + step
      : Math.ceil(percent / step) * step - step;
  return clampSpeed(next / 100);
}

export function effectiveBpm(tempo: number, speed: number): number {
  return Math.round(tempo * speed);
}

/** La velocidad con que un tempo escrito suena a esos BPM. */
export const speedForBpm = (bpm: number, tempo: number): number => clampSpeed(bpm / tempo);

/** Los BPM a los que se puede llevar ese tempo. */
export const bpmRange = (tempo: number) => ({
  min: effectiveBpm(tempo, MIN_SPEED),
  max: effectiveBpm(tempo, MAX_SPEED),
});
