import type { Recording, SyncPoint } from '../domain/recording';
import type { ScoreEngine } from '../engine/types';
import { deleteRecording, readRecording, saveRecording } from '../storage/library';
import type { usePracticeStore } from '../store/practice';

/** Con más, el navegador puede negarse a guardarla. */
const LARGEST = 80 * 1024 * 1024;

/** Si el navegador sabe reproducir ese archivo. */
function canPlay(file: Blob): Promise<boolean> {
  const url = URL.createObjectURL(file);
  const audio = new Audio();
  return new Promise<boolean>((resolve) => {
    audio.onloadedmetadata = () => resolve(audio.duration > 0);
    audio.onerror = () => resolve(false);
    audio.src = url;
  }).finally(() => URL.revokeObjectURL(url));
}

/** La grabación original de la canción: suena junto a la tablatura y lleva el tiempo. */
export function createRecordings(
  store: ReturnType<typeof usePracticeStore>,
  engineOf: () => ScoreEngine | null,
  /** Las marcas también van en la copia de los cambios. */
  scheduleDraft: () => void,
) {
  /** Aparte de la reactividad: son megas. */
  let current: Recording | null = null;
  let restoring = {};

  function use(recording: Recording | null): void {
    const engine = engineOf();
    if (recording || current) engine?.setRecording(recording);
    current = recording;
    store.recording = recording && { name: recording.name, synced: recording.points.length > 0 };
  }

  /** Lo que se esté leyendo es de la canción que se deja. */
  function leave(): void {
    restoring = {};
  }

  /** Al mostrar una canción. En un fragmento sus marcas no calzan. */
  async function restore(songId: string | null, edited: boolean): Promise<void> {
    leave();
    const turn = restoring;
    current = null;
    store.recording = null;
    const engine = engineOf();
    if (!engine || !songId) return;
    const saved = await readRecording(songId).catch(() => undefined);
    if (turn !== restoring) return;
    const recording = saved ?? engine.ownRecording();
    if (!recording) return;
    // Con cambios guardados, las marcas vienen en ellos: siguieron a sus compases.
    const moved = edited ? engine.syncPoints() : [];
    use(moved.length ? { ...recording, points: moved } : recording);
  }

  async function add(file: File): Promise<void> {
    store.saveMessage = null;
    const { songId } = store;
    if (!songId) return;
    if (file.size > LARGEST)
      store.saveMessage = 'Esa grabación pesa más de 80 MB: usa un MP3 o un OGG.';
    else if (!(await canPlay(file)))
      store.saveMessage = `El navegador no puede reproducir «${file.name}». Prueba con un MP3.`;
    if (store.saveMessage || store.songId !== songId) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    use({ name: file.name.replace(/\.[^.]+$/, ''), bytes, points: [] });
    if (store.edited) scheduleDraft();
    store.syncing = true;
    await keep(songId);
  }

  async function keep(songId: string): Promise<void> {
    if (!current) return;
    try {
      await saveRecording(songId, current);
    } catch {
      store.saveMessage = 'La grabación no cabe en el navegador: durará solo esta visita.';
    }
  }

  async function sync(points: SyncPoint[]): Promise<void> {
    const { songId } = store;
    if (!current || !songId) return;
    use({ ...current, points });
    if (store.edited) scheduleDraft();
    await keep(songId);
  }

  async function remove(): Promise<void> {
    const { songId } = store;
    use(null);
    if (store.edited) scheduleDraft();
    if (songId) await deleteRecording(songId).catch(() => {});
  }

  return {
    leave,
    restore,
    add,
    sync,
    remove,
    points: () => engineOf()?.syncPoints() ?? [],
    /** Para oírla sola al marcar los compases. */
    sound: () => current && new Blob([current.bytes]),
  };
}
