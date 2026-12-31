import { DRUM_KIT, partOf } from '../domain/ensembles';
import { NEW_MIX, type TrackMix } from '../domain/types';
import type { Arrangement } from '../editing/arrangement';
import type { ScoreEngine } from '../engine/types';
import type { usePracticeStore } from '../store/practice';
import type { createEditing } from './editing';

/** Agregar, quitar y ordenar instrumentos: la mezcla y lo que se ve van con su pista, no con su número. */
export function createArranging(
  store: ReturnType<typeof usePracticeStore>,
  engineOf: () => ScoreEngine | null,
  sendMix: (index: number) => void,
) {
  /** También los de las pistas quitadas: deshacer las devuelve como sonaban. */
  const mixes = new Map<number, TrackMix>();

  function arrange({ before, after, track }: Arrangement): void {
    before.forEach((id, i) => {
      const mix = store.mixes[i];
      if (mix) mixes.set(id, mix);
    });
    const seen = new Set(store.shown.map((i) => before[i]));
    const shown = after.flatMap((id, i) =>
      store.orchestra || i === track || seen.has(id) ? [i] : [],
    );
    store.$patch((state) => {
      state.mixes = after.map((id) => mixes.get(id) ?? { ...NEW_MIX });
      state.shown = shown;
      state.track = track;
      state.arranged = true;
    });
    const engine = engineOf();
    engine?.arrange(shown);
    engine?.setActiveTrack(track);
    for (const i of store.mixes.keys()) sendMix(i);
  }

  return { arrange };
}

/** Desde la lista de instrumentos: si no se está editando, empieza a editar. */
export async function addInstrument(
  editing: ReturnType<typeof createEditing>,
  program: number | 'drums',
): Promise<void> {
  await editing.setEditing(true);
  editing.withEditor((editor) =>
    editor.tracks.add(program === 'drums' ? DRUM_KIT : partOf(program)),
  );
}
