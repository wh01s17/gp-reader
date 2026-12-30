import { defineStore } from 'pinia';
import type { SavedSong } from '../storage/library';
import * as storage from '../storage/library';
import { takeSongSettings } from '../storage/songSettings';

/** Canciones guardadas en este navegador. Si no deja guardar, la lista queda vacía y todo lo demás sigue. */
export const useLibraryStore = defineStore('library', {
  state: () => ({
    songs: [] as SavedSong[],
    lastRemoved: null as { title: string } | null,
  }),
  actions: {
    async load(): Promise<void> {
      this.songs = await storage.listSongs().catch(() => []);
    },
    async save(song: Omit<SavedSong, 'openedAt'>, bytes: Uint8Array): Promise<void> {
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
      const bytes = await this.read(id);
      if (!song) return;
      await storage.deleteSong(id);
      const restoreSettings = takeSongSettings(id);
      restore = async () => {
        if (bytes) await storage.saveSong({ ...song }, bytes);
        restoreSettings();
      };
      this.lastRemoved = { title: song.title };
      await this.load();
    },
    async undoRemove(): Promise<void> {
      await restore();
      this.forgetRemoved();
      await this.load();
    },
    forgetRemoved(): void {
      restore = async () => {};
      this.lastRemoved = null;
    },
  },
});

let restore = async () => {};
