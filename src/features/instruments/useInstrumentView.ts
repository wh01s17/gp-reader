import { onBeforeUnmount, onMounted, shallowRef } from 'vue';
import { useSession } from '../../app/session';
import type { InstrumentView } from '../../domain/types';

/** Notas de la pista activa: lo que suena o, en pausa, lo que hay bajo el cursor. */
export function useInstrumentView() {
  const session = useSession();
  const view = shallowRef<InstrumentView>({ current: [], struck: [], next: [], bar: [] });
  let stop = () => {};
  onMounted(() => {
    stop = session.onInstrumentView((next) => {
      view.value = next;
    });
  });
  onBeforeUnmount(() => stop());
  return view;
}
