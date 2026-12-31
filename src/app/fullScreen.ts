import type { usePracticeStore } from '../store/practice';

/**
 * Solo la hoja, los instrumentos y los controles. Pide además toda la pantalla; si el navegador no la da
 * (iPhone) o la niega, aprovecha la ventana.
 */
export function createFullScreen(store: ReturnType<typeof usePracticeStore>) {
  /** Salir con Esc o con el gesto del sistema lo resuelve el navegador, que solo avisa. */
  const onChange = () => {
    if (!document.fullscreenElement) store.fullScreen = false;
  };
  document.addEventListener('fullscreenchange', onChange);

  async function set(on: boolean): Promise<void> {
    if (!store.info || store.fullScreen === on) return;
    store.fullScreen = on;
    try {
      if (on) await document.documentElement.requestFullscreen();
      else if (document.fullscreenElement) await document.exitFullscreen();
      // Se arrepintió antes de que el navegador respondiera.
      if (on && !store.fullScreen) await document.exitFullscreen();
    } catch {
      // Sin permiso o sin soporte: queda la ventana.
    }
  }

  return { set, dispose: () => document.removeEventListener('fullscreenchange', onChange) };
}
