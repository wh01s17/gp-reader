import type * as alphaTab from '@coderline/alphatab';
import type { EditCursor, Span } from '../domain/editing';

/** Lo que un comando puede cambiar. Solo `src/editing/` lo recibe: el `Score` no sale de ahí. */
export interface EditContext {
  readonly score: alphaTab.model.Score;
  readonly settings: alphaTab.Settings;
}

export interface EditableEngine {
  /** `null` sin canción abierta. */
  editContext(): EditContext | null;
  /**
   * Tras cambiar el modelo: redibuja desde ese compás, o todo con `null`, y renueva el audio sin perder el lugar.
   * Con `tracksToo` avisa de inmediato cómo quedaron las pistas.
   */
  refresh(firstBar: number | null, tracksToo?: boolean): void;
  /**
   * El cursor de edición y los tiempos elegidos, sobre la hoja. En pausa, la reproducción lo acompaña.
   * `null` sale del modo edición.
   */
  showEditCursor(cursor: EditCursor | null, chosen?: Span | null): void;
  /** Las pistas de la hoja, de arriba abajo. */
  shownTracks(): number[];
  /** Hace sonar un tiempo recién escrito, si la canción está en pausa. */
  hear(beat: alphaTab.model.Beat): void;
}
