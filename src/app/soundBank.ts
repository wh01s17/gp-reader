import { readSoundBank } from '../domain/soundBank';
import { LoadError } from '../domain/types';
import type { ScoreEngine } from '../engine/types';
import { deleteSoundBank, readSavedBank, saveSoundBank } from '../storage/library';
import type { usePracticeStore } from '../store/practice';

const messageOf = (error: unknown) =>
  error instanceof LoadError ? error.message : 'No se pudo cargar el banco. Inténtalo otra vez.';

/** El banco de sonidos propio: suena sobre el incluido, que pone lo que falte. */
export function createSoundBank(
  store: ReturnType<typeof usePracticeStore>,
  engineOf: () => ScoreEngine | null,
) {
  async function attempt(task: (engine: ScoreEngine) => Promise<void>): Promise<void> {
    const engine = engineOf();
    if (!engine || store.bankLoading) return;
    store.bankLoading = true;
    store.bankMessage = null;
    try {
      await task(engine);
    } catch (error) {
      store.bankMessage = messageOf(error);
    } finally {
      store.bankLoading = false;
    }
  }

  const loadSoundBank = (file: File) =>
    attempt(async (engine) => {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const bank = readSoundBank(bytes, file.name);
      await engine.setSoundBank(bytes);
      store.bank = bank;
      try {
        await saveSoundBank({ ...bank, bytes });
      } catch {
        await deleteSoundBank().catch(() => {});
        store.bankMessage = 'No cabe en el navegador: tendrás que cargarlo en cada visita.';
      }
    });

  const resetSoundBank = () =>
    attempt(async (engine) => {
      await engine.setSoundBank(null);
      store.bank = null;
      await deleteSoundBank();
    });

  /** El de la última visita. */
  const restoreSoundBank = () =>
    attempt(async (engine) => {
      const saved = await readSavedBank().catch(() => undefined);
      if (!saved) return;
      await engine.setSoundBank(saved.bytes);
      store.bank = { name: saved.name, click: saved.click };
    });

  return { loadSoundBank, resetSoundBank, restoreSoundBank };
}
