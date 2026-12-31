import { computed } from 'vue';
import { useSession } from '../../app/session';
import { toggleNotation } from '../../domain/view';
import { onPhone } from '../../ui/phone';

/** Lo que se ve de la canción, para los botones de la barra y el menú Ver. */
export function useSheetView() {
  const session = useSession();
  const { store } = session;
  // Sin cuerdas no hay tablatura: esas pistas siempre van en partitura.
  const stringed = computed(() => store.shown.some((i) => store.tracks[i]?.kind === 'stringed'));
  const tab = computed(() => stringed.value && store.sheetNotation !== 'score');
  const score = computed(() => !stringed.value || store.sheetNotation !== 'tab');
  const toggle = (part: 'tab' | 'score') =>
    session.setNotation(toggleNotation(store.sheetNotation, part));
  /** En un teléfono caben la hoja y un panel: al abrir uno se cierra el otro. */
  function toggleBoard(board: 'neck' | 'keyboard') {
    const on = !store[board];
    const other = board === 'neck' ? 'keyboard' : 'neck';
    session.setPreferences({ [board]: on, ...(on && onPhone() && { [other]: false }) });
  }
  return { stringed, tab, score, toggle, toggleBoard };
}
