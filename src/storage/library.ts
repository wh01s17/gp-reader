import type { Recording } from '../domain/recording';
import type { SoundBank } from '../domain/soundBank';

export interface SavedSong {
  id: string;
  title: string;
  artist: string;
  /** Milisegundos desde 1970. */
  openedAt: number;
}

const SONGS = 'songs';
/** Aparte de los datos, para listar sin leer los archivos. */
const FILES = 'files';

let database: Promise<IDBDatabase> | null = null;

function connect(): Promise<IDBDatabase> {
  database ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('gp-reader', 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(SONGS, { keyPath: 'id' });
      request.result.createObjectStore(FILES);
    };
    request.onsuccess = () => {
      const db = request.result;
      // Otra pestaña necesita actualizar la base: se suelta y se vuelve a abrir cuando haga falta.
      db.onversionchange = () => {
        db.close();
        database = null;
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  }).catch((error) => {
    database = null;
    throw error;
  });
  return database;
}

/** Una transacción: se resuelve cuando todo quedó escrito. */
async function run<T>(
  mode: IDBTransactionMode,
  work: (songs: IDBObjectStore, files: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await connect();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([SONGS, FILES], mode);
    const request = work(transaction.objectStore(SONGS), transaction.objectStore(FILES));
    transaction.oncomplete = () => resolve(request.result);
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

/** Lo último que se abrió, primero. */
export async function listSongs(): Promise<SavedSong[]> {
  const songs = await run<SavedSong[]>('readonly', (store) => store.getAll());
  return songs.sort((a, b) => b.openedAt - a.openedAt);
}

export async function readFile(id: string): Promise<Uint8Array<ArrayBuffer> | undefined> {
  return run('readonly', (_, files) => files.get(id));
}

export async function saveSong(song: SavedSong, bytes: Uint8Array): Promise<void> {
  await run('readwrite', (songs, files) => {
    files.put(bytes, song.id);
    return songs.put(song);
  });
}

/** Junto a los archivos de las canciones, que se guardan por su hash. */
const BANK = 'sound-bank';

export interface SavedBank extends SoundBank {
  bytes: Uint8Array<ArrayBuffer>;
}

export async function readSavedBank(): Promise<SavedBank | undefined> {
  return run('readonly', (_, files) => files.get(BANK));
}

export async function saveSoundBank(bank: SavedBank): Promise<void> {
  await run('readwrite', (_, files) => files.put(bank, BANK));
}

export async function deleteSoundBank(): Promise<void> {
  await run('readwrite', (_, files) => files.delete(BANK));
}

/** La versión editada de una canción, junto al original que nunca se toca. */
const draftKey = (id: string) => `draft:${id}`;

export async function readDraft(id: string): Promise<Uint8Array<ArrayBuffer> | undefined> {
  return run('readonly', (_, files) => files.get(draftKey(id)));
}

export async function saveDraft(id: string, bytes: Uint8Array): Promise<void> {
  await run('readwrite', (_, files) => files.put(bytes, draftKey(id)));
}

export async function deleteDraft(id: string): Promise<void> {
  await run('readwrite', (_, files) => files.delete(draftKey(id)));
}

/** La grabación que se puso a una canción. */
const recordingKey = (id: string) => `recording:${id}`;

export async function readRecording(id: string): Promise<Recording | undefined> {
  return run('readonly', (_, files) => files.get(recordingKey(id)));
}

export async function saveRecording(id: string, recording: Recording): Promise<void> {
  await run('readwrite', (_, files) => files.put(recording, recordingKey(id)));
}

export async function deleteRecording(id: string): Promise<void> {
  await run('readwrite', (_, files) => files.delete(recordingKey(id)));
}

export async function deleteSong(id: string): Promise<void> {
  await run('readwrite', (songs, files) => {
    files.delete(id);
    files.delete(draftKey(id));
    files.delete(recordingKey(id));
    return songs.delete(id);
  });
}
