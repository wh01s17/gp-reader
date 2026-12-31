import { type ComputedRef, computed } from 'vue';
import { useSession } from '../../app/session';
import { rangeContains } from '../../domain/bars';
import type { BarRange } from '../../domain/types';

/** Los compases marcados, si el cursor está en ellos; si no, el del cursor. */
export function useChosenBars(): ComputedRef<BarRange> {
  const { store } = useSession();
  return computed(() => {
    const { loop, loopOn, edit } = store;
    const bar = edit?.cursor.bar ?? 0;
    return loopOn && loop && rangeContains(loop, bar) ? { ...loop } : { start: bar, end: bar };
  });
}
