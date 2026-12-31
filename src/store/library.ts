import { defineStore } from 'pinia';
import type { SavedSong } from '../storage/library';
import * as storage from '../storage/library';
import { takeSongSettings } from '../storage/songSettings';

/** Canciones guardadas en este navegador. Si no deja guardar, la lista queda vacía y todo lo demás sigue. */
export const useLibraryStore = defineStore('library', {
  state: () => ({
    songs: [] as SavedSong[],
    lastRemoved: null as { title: string } | null,
    /** Quitadas en esta visita, y no vueltas a abrir. */
    removed: [] as string[],
  }),
  actions: {
    async load(): Promise<void> {
      this.songs = await storage.listSongs().catch(() => []);
    },
    async save(song: Omit<SavedSong, 'openedAt'>, bytes: Uint8Array): Promise<void> {
      this.keep(song.id);
      try {
        await storage.saveSong({ ...song, openedAt: Date.now() }, bytes);
      } catch {
        return;
      }
      await this.load();
    },
    read: (id: string) => storage.readFile(id).catch(() => undefined),
    /** Borra el archivo y sus ajustes. `undoRemove` los devuelve mientras no se quite otra. */
    async remove(id: string): Promise<void> {
      const song = this.songs.find((s) => s.id === id);
      if (!song) return;
      // Antes de tocar el disco: lo que cambie desde ahora en la canción abierta ya no se guarda.
      this.removed.push(id);
      const restoreSettings = takeSongSettings(id);
      const [bytes, draft] = await Promise.all([
        this.read(id),
        storage.readDraft(id).catch(() => undefined),
      ]);
      try {
        await storage.deleteSong(id);
      } catch {
        restoreSettings();
        this.keep(id);
        return;
      }
      restore = async () => {
        // Primero los ajustes: si sigue abierta, lo que cambie desde ahora ya se guarda.
        restoreSettings();
        this.keep(id);
        if (bytes) await storage.saveSong({ ...song }, bytes);
        if (draft) await storage.saveDraft(id, draft);
      };
      this.lastRemoved = { title: song.title };
      await this.load();
    },
    async undoRemove(): Promise<void> {
      await restore();
      this.forgetRemoved();
      await this.load();
    },
    keep(id: string): void {
      this.removed = this.removed.filter((other) => other !== id);
    },
    forgetRemoved(): void {
      restore = async () => {};
      this.lastRemoved = null;
    },
  },
});

let restore = async () => {};
