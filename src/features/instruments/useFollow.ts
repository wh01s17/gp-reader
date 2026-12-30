import { type Ref, watch } from 'vue';
import { reducedMotion } from '../../ui/motion';

const MARGIN = 40;

/** En un teléfono el panel es más angosto que el mástil o el teclado: se corre hasta lo que suena. */
export function useFollow(
  board: Readonly<Ref<HTMLElement | null>>,
  spot: () => number | undefined,
) {
  watch(
    spot,
    (x) => {
      const panel = board.value?.parentElement;
      if (x === undefined || !panel || panel.scrollWidth <= panel.clientWidth) return;
      const seen = x - panel.scrollLeft;
      if (seen > MARGIN && seen < panel.clientWidth - MARGIN) return;
      panel.scrollTo({
        left: x - panel.clientWidth * 0.4,
        behavior: reducedMotion() ? 'instant' : 'smooth',
      });
    },
    { flush: 'post' },
  );
}
