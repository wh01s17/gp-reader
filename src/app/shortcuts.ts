import type { Session } from './session';

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.matches('input:not([type=range]), select, textarea, [contenteditable]');

/** Lee event.key, no la posición física, para que - y + sirvan en cualquier teclado. */
export function handleShortcut(event: KeyboardEvent, session: Session): boolean {
  if (event.metaKey || event.altKey || isTyping(event.target)) return false;
  if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !event.shiftKey) {
    session.step(event.key === 'ArrowRight' ? 1 : -1, event.ctrlKey);
    return true;
  }
  if (event.ctrlKey) return false;
  const { store } = session;
  switch (event.key) {
    case ' ':
      // Con foco de teclado en un botón, Espacio pertenece a ese botón.
      if (event.target instanceof HTMLButtonElement && !event.shiftKey) return false;
      if (event.repeat) return true;
      if (event.shiftKey) session.toStart();
      session.togglePlay();
      return true;
    case 'Home':
      session.toStart();
      return true;
    case '-':
      session.nudgeSpeed(-1);
      return true;
    case '+':
    case '=':
      session.nudgeSpeed(1);
      return true;
    case '0':
      session.setSpeed(1);
      return true;
    case 'l':
      session.toggleLoop();
      return true;
    case 'L':
      session.toggleTrainer();
      return true;
    case 's':
      session.toggleMix(store.track, 'solo');
      return true;
    case 'm':
      session.toggleMix(store.track, 'mute');
      return true;
    default:
      return false;
  }
}

export function installShortcuts(session: Session): () => void {
  const onKeydown = (event: KeyboardEvent) => {
    // El mástil de velocidad usa las flechas cuando tiene el foco.
    if (event.defaultPrevented) return;
    if (session.store.info && handleShortcut(event, session)) event.preventDefault();
  };
  // Tras un clic de ratón el botón suelta el foco; si no, Espacio lo repetiría en vez de dar play.
  const onClick = (event: MouseEvent) => {
    if (event.detail > 0 && event.target instanceof Element) event.target.closest('button')?.blur();
  };
  window.addEventListener('keydown', onKeydown);
  window.addEventListener('click', onClick);
  return () => {
    window.removeEventListener('keydown', onKeydown);
    window.removeEventListener('click', onClick);
  };
}
