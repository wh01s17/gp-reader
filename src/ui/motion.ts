import { gsap } from 'gsap';

/** Quien pide menos movimiento en su sistema ve cada cosa directamente en su estado final. */
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Si el navegador se queda pegado un momento, la animación sigue donde iba en vez de saltar.
gsap.ticker.lagSmoothing(80, 16);

export { gsap };
