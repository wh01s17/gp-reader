import { rangeContains } from '../domain/bars';
import type { EditState } from '../domain/editing';
import { rangeInSong } from '../domain/tabs';
import type { BarPlace, BarRange } from '../domain/types';
import type { Arrangement } from '../editing/arrangement';
import type { Editor } from '../editing/editor';
import type { KeptScore, ScoreEngine } from '../engine/types';
import { deleteDraft, saveDraft } from '../storage/library';
import { useLibraryStore } from '../store/library';
import type { usePracticeStore } from '../store/practice';
import { saveFile } from '../ui/saveFile';

/** Exportar un tema largo detiene la pantalla medio segundo: se espera a que se deje de escribir. */
const DRAFT_DELAY = 1500;

/** Lo que un documento abierto recuerda de su edición. */
export interface EditedDocument {
  /** Cambios de otra visita: se abren en vez del archivo. */
  draft?: Uint8Array | undefined;
  /** La canción con sus cambios, mientras se ve otra pestaña. */
  kept?: KeptScore | null;
  editor?: Editor;
}

/** El modo edición, y la copia de los cambios en el navegador. El archivo original no se toca. */
export function createEditing(
  store: ReturnType<typeof usePracticeStore>,
  engineOf: () => ScoreEngine | null,
  documentOf: () => EditedDocument | undefined,
  /** El cursor cambió de pista o de compás. */
  onMove: (track: number, bar: number) => void,
  onArrange: (arrangement: Arrangement) => void,
) {
  const library = useLibraryStore();
  let arriving: ((editor: Editor) => void)[] = [];
  let draftTimer: ReturnType<typeof setTimeout> | undefined;

  function onChange(state: EditState): void {
    store.edit = state;
    store.edited = state.edited;
    store.clip = state.clip?.text ?? null;
    onMove(state.cursor.track, state.cursor.bar);
  }

  async function setEditing(on: boolean): Promise<void> {
    const engine = engineOf();
    const document = documentOf();
    if (!engine || !document || !store.songId || store.loading || on === store.editing) return;
    if (!on) {
      // Después de lo último que se tecleó, que puede estar esperando un dibujo.
      withEditor(leave);
      return;
    }
    store.editing = true;
    // Lo que se teclee mientras carga espera su turno.
    arriving = [];
    try {
      const { Editor } = await import('../editing/editor');
      // Mientras cargaba se salió o se pasó a otra canción.
      if (documentOf() !== document || !store.editing) return;
      document.editor ??= new Editor(engine, Boolean(document.draft), onChange, onArrange);
    } catch {
      leave();
      store.error = 'No se pudo cargar el editor. Revisa tu conexión.';
      return;
    }
    const { editor } = document;
    editor.enter(store.sheetNotation);
    // Al volver al mismo compás se conserva el tiempo exacto.
    if (editor.cursor.bar === store.bar && editor.cursor.track === store.track) editor.publish();
    else editor.moveTo({ track: store.track, staff: 0, bar: store.bar, beat: 0 });
    const waiting = arriving;
    arriving = [];
    for (const work of waiting) withEditor(work);
  }

  function leave(): void {
    if (!store.editing) return;
    documentOf()?.editor?.leave();
    store.editing = false;
    store.edit = null;
    void flushDraft();
  }

  function withEditor(work: (editor: Editor) => void): void {
    if (!store.editing || store.loading) return;
    const editor = documentOf()?.editor;
    if (!editor || !store.edit) {
      arriving.push(work);
      return;
    }
    engineOf()?.whenDrawn(() => {
      // Se salió mientras esperaba.
      if (!store.editing || documentOf()?.editor !== editor) return;
      const { version } = editor;
      work(editor);
      if (editor.version !== version) scheduleDraft();
    });
  }

  /** Lo elegido, si el cursor está ahí. */
  const selected = (bar: number): BarRange | undefined =>
    store.loopOn && store.loop && rangeContains(store.loop, bar) ? { ...store.loop } : undefined;

  /** Desde la lectura entra primero a editar: lo copiado es para pegarlo. */
  async function onBars(at: BarPlace | null, work: (editor: Editor) => void): Promise<void> {
    if (!store.editing) await setEditing(true);
    withEditor((editor) => {
      if (at) editor.moveTo({ ...at, ...(at.bar !== editor.cursor.bar && { beat: 0 }) });
      work(editor);
    });
  }

  /** Copia o corta compases: los del menú o, sin él, los elegidos o el del cursor. */
  function copyBars({ all = false, cut = false } = {}, menu?: { range: BarRange; at: BarPlace }) {
    void onBars(menu?.at ?? null, (editor) => {
      // Los tiempos elegidos mandan sobre los compases del bucle.
      const range = menu?.range ?? (editor.hasChosen ? undefined : selected(editor.cursor.bar));
      if (cut) editor.cutBars(range, all);
      else editor.copyBars(range, all);
    });
  }

  /** Encima de lo que haya, o antes en compases nuevos. */
  function pasteBars(insert: boolean, menu?: { range: BarRange; at: BarPlace }): void {
    void onBars(menu ? { ...menu.at, bar: menu.range.start } : null, (editor) =>
      editor.pasteBars(insert),
    );
  }

  /** Sale y deja la canción como estaba al empezar a editar. */
  function discardAndLeave(): void {
    withEditor((editor) => {
      editor.discard();
      leave();
    });
  }

  function scheduleDraft(): void {
    store.draft = 'pending';
    clearTimeout(draftTimer);
    draftTimer = setTimeout(() => {
      // Sonando se notaría el tirón.
      if (store.playing) scheduleDraft();
      else void flushDraft();
    }, DRAFT_DELAY);
  }

  /** Guarda ya lo pendiente: al salir de la canción o de la página. */
  async function flushDraft(): Promise<void> {
    clearTimeout(draftTimer);
    const { songId } = store;
    if (store.draft !== 'pending' || !songId) return;
    store.draft = null;
    // Quitada de recientes con la canción abierta: sus cambios no deben volver.
    if (library.removed.includes(songId)) return;
    const report = (result: 'saved' | 'failed' | null) => {
      if (store.songId === songId && store.draft === null) store.draft = result;
    };
    try {
      const file = store.edited ? engineOf()?.saveGp(true) : null;
      // Deshecho hasta el principio, no hay nada que recordar.
      if (file) await saveDraft(songId, file.bytes);
      else await deleteDraft(songId);
      report(file ? 'saved' : null);
    } catch {
      report('failed');
    }
  }

  /** Olvida los cambios de la canción a la vista. Después hay que volver a cargarla. */
  async function discard(): Promise<void> {
    clearTimeout(draftTimer);
    store.draft = null;
    if (store.songId) await deleteDraft(store.songId);
  }

  function saveGp(): void {
    if (store.editing) withEditor(download);
    else download();
  }

  function download(): void {
    const { info } = store;
    const file = engineOf()?.saveGp();
    if (!info || !file) return;
    const part = store.tabs.find((tab) => tab.id === store.tab)?.range;
    const bars = part && rangeInSong({ start: 1, end: 1 + part.end - part.start }, part);
    const suffix = bars ? ` (${bars.start}-${bars.end})` : store.edited ? ' (editado)' : '';
    saveFile(new Blob([file.bytes]), `${info.title || 'Sin título'}${suffix}.gp`);
    const { lossyCurves } = file;
    if (!lossyCurves) store.saveMessage = null;
    else
      store.saveMessage =
        lossyCurves === 1
          ? 'Guardado. Un bend tenía más vueltas de las que admite un .gp y quedó más simple.'
          : `Guardado. ${lossyCurves} bends tenían más vueltas de las que admite un .gp y quedaron más simples.`;
  }

  return {
    setEditing,
    leave,
    discardAndLeave,
    withEditor,
    copyBars,
    pasteBars,
    scheduleDraft,
    flushDraft,
    discard,
    saveGp,
  };
}
