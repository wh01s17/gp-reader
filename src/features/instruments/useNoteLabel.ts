import { useSession } from '../../app/session';
import { pitchName, pitchNameWithOctave } from '../../domain/pitch';
import { intervalLabel, intervalName } from '../../domain/scales';

/** Cómo se rotula una nota: por su nombre o por su distancia a la tónica elegida. */
export function useNoteLabel() {
  const { store } = useSession();
  return {
    short: (midi: number) =>
      store.scale && store.intervals
        ? intervalLabel(midi, store.scale.root)
        : pitchName(midi, store.latinNames),
    /** Al señalar una nota: con octava y, si hay tónica, el intervalo con todas sus letras. */
    long: (midi: number) => {
      const name = pitchNameWithOctave(midi, store.latinNames);
      return store.scale ? `${name} · ${intervalName(midi, store.scale.root)}` : name;
    },
  };
}
