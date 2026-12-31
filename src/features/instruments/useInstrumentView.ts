import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue';
import { useSession } from '../../app/session';
import { heardView } from '../../domain/transpose';
import type { InstrumentView } from '../../domain/types';

/** Notas de la pista activa: lo que suena o, en pausa, lo que hay bajo el cursor. Con la altura que se oye. */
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
  return computed(() => heardView(view.value, session.transposeOf(session.store.track)));
}
