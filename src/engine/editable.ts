import type * as alphaTab from '@coderline/alphatab';

/** Lo que un comando puede cambiar. Solo `src/editing/` lo recibe: el `Score` no sale de ahí. */
export interface EditContext {
  readonly score: alphaTab.model.Score;
  readonly settings: alphaTab.Settings;
}

export interface EditableEngine {
  /** `null` sin canción abierta. */
  editContext(): EditContext | null;
  /** Tras cambiar el modelo: redibuja desde ese compás y renueva el audio sin perder el lugar. */
  refresh(firstBar: number): void;
}
