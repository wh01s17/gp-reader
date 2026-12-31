import type { usePracticeStore } from '../store/practice';

/** El iPhone no deja poner una página a pantalla completa. */
export const canFullScreen = () => document.fullscreenEnabled === true;

/** La misma interfaz, entera, sin el navegador alrededor. No oculta ni mueve nada. */
export function createFullScreen(store: ReturnType<typeof usePracticeStore>) {
  /** También se sale con Esc o con el gesto del sistema: manda lo que diga el navegador. */
  const onChange = () => {
    store.fullScreen = Boolean(document.fullscreenElement);
  };
  document.addEventListener('fullscreenchange', onChange);

  async function set(on: boolean): Promise<void> {
    try {
      if (on) await document.documentElement.requestFullscreen();
      else if (document.fullscreenElement) await document.exitFullscreen();
    } catch {
      // Sin permiso, todo sigue como estaba.
    }
  }

  return { set, dispose: () => document.removeEventListener('fullscreenchange', onChange) };
}
