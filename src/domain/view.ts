export type Notation = 'tab' | 'score' | 'both';

export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 2;
const ZOOM_STEP = 0.1;

/** Quitar la única vista visible muestra la otra: la hoja nunca queda vacía. */
export function toggleNotation(current: Notation, part: 'tab' | 'score'): Notation {
  const other = part === 'tab' ? 'score' : 'tab';
  if (current === 'both' || current === part) return other;
  return 'both';
}

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return 1;
  return Math.round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom)) * 100) / 100;
}

export const stepZoom = (zoom: number, direction: 1 | -1) =>
  clampZoom(zoom + direction * ZOOM_STEP);

export const MIN_UI_SIZE = 0.8;
export const MAX_UI_SIZE = 1.5;

export const clampUiSize = (size: number): number =>
  Number.isFinite(size)
    ? Math.round(Math.min(MAX_UI_SIZE, Math.max(MIN_UI_SIZE, size)) * 100) / 100
    : 1;

export const stepUiSize = (size: number, direction: 1 | -1) =>
  clampUiSize(size + direction * ZOOM_STEP);

export function clampVolume(volume: number): number {
  return Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 1;
}
