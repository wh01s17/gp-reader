import { toggleNotation } from '../domain/view';
import { handleEditShortcut } from './editShortcuts';
import type { Session } from './session';

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.matches(
    'input:not([type=range], [type=radio], [type=checkbox]), select, textarea, [contenteditable]',
  );

const isChoice = (target: EventTarget | null) =>
  target instanceof HTMLInputElement && (target.type === 'radio' || target.type === 'checkbox');

/** Un deslizador o una opción con foco de teclado usa sus propias teclas. */
const isAdjusting = ({ key, target }: KeyboardEvent) =>
  (isChoice(target) && key.startsWith('Arrow')) ||
  (target instanceof HTMLInputElement &&
    target.type === 'range' &&
    /^(Arrow|Home|End|Page)/.test(key));

/** Teclas que pulsan un botón de la pantalla, por su `data-shortcut`. */
const COMMANDS: Record<string, string> = {
  o: 'open',
  'Ctrl+o': 'open',
  'Ctrl+p': 'print',
  '?': 'help',
  e: 'scale',
};

/** Un clic real: los menús se anclan a su botón y le devuelven el foco al cerrarse. */
function runCommand(event: KeyboardEvent, commands: Record<string, string>): boolean {
  const command = commands[(event.ctrlKey ? 'Ctrl+' : '') + event.key];
  const button = command && document.querySelector<HTMLElement>(`[data-shortcut=${command}]`);
  if (!button) return false;
  button.click();
  return true;
}

const HOME_COMMANDS: Record<string, string> = {
  ...COMMANDS,
  '-': 'slower',
  '+': 'faster',
  '=': 'faster',
  ' ': 'play',
};

/** En el inicio, las teclas de siempre mueven el riff de muestra. */
function handleHome(event: KeyboardEvent): boolean {
  if (event.metaKey || event.altKey || document.querySelector('dialog[open]')) return false;
  // Con foco en un botón, Espacio pertenece a ese botón.
  if (event.key === ' ' && event.target instanceof HTMLButtonElement) return false;
  return runCommand(event, HOME_COMMANDS);
}

/** Lee event.key, no la posición física, para que - y + sirvan en cualquier teclado. */
export function handleShortcut(event: KeyboardEvent, session: Session): boolean {
  if (event.metaKey || document.querySelector('dialog[open]')) return false;
  const saves = event.ctrlKey && !event.altKey && event.key === 's';
  // Guardar vale también a medio escribir en un campo: soltarlo aplica lo escrito.
  if (saves && isTyping(event.target)) (event.target as HTMLElement).blur();
  else if (isTyping(event.target)) return false;
  if (saves) {
    session.saveGp();
    return true;
  }
  if (session.store.editing && !isAdjusting(event) && handleEditShortcut(event, session))
    return true;
  const horizontal = { ArrowLeft: -1, ArrowRight: 1 }[event.key] as 1 | -1 | undefined;
  if (event.altKey) {
    if (!horizontal || !event.shiftKey) return false;
    session.stepSection(horizontal);
    return true;
  }
  if (isAdjusting(event)) return false;
  if (horizontal && !event.shiftKey) {
    session.step(horizontal, event.ctrlKey);
    return true;
  }
  if (runCommand(event, COMMANDS)) return true;
  if (event.ctrlKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
    session.stepTrack(event.key === 'ArrowDown' ? 1 : -1);
    return true;
  }
  if (event.ctrlKey && ![' ', 'Home', 'End'].includes(event.key)) return false;
  const { store } = session;
  switch (event.key) {
    case ' ':
      // Con foco de teclado en un botón, Espacio pertenece a ese botón.
      if (event.target instanceof HTMLButtonElement && !event.shiftKey && !event.ctrlKey)
        return false;
      if (isChoice(event.target)) return false;
      if (event.repeat) return true;
      if (event.shiftKey || event.ctrlKey) session.playFromStart();
      else session.togglePlay();
      return true;
    case 'Home':
      session.toStart();
      return true;
    case 'End':
      session.toEnd();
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
    case 'F9':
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
    case 'p':
      session.setNotation(toggleNotation(store.sheetNotation, 'score'));
      return true;
    case 'f':
      session.setPreferences({ neck: !store.neck });
      return true;
    case 'a':
      session.toggleChord();
      return true;
    case 't':
      session.openTuner();
      return true;
    case 'k':
      session.setPreferences({ keyboard: !store.keyboard });
      return true;
    case ',':
      session.stepTab(-1);
      return true;
    case '.':
      session.stepTab(1);
      return true;
    case 'F':
      if (!event.repeat) void session.setFullScreen(!store.fullScreen);
      return true;
    case 'Escape':
      if (!store.fullScreen) return false;
      void session.setFullScreen(false);
      return true;
    case 'W':
      if (store.tab && !event.repeat) void session.closeTab(store.tab);
      return true;
    case 'E':
      if (!event.repeat) void session.setEditing(!store.editing);
      return true;
    case 'O':
      if (store.orchestra || store.tracks.length > 1) session.setOrchestra(!store.orchestra);
      return true;
    case 'g':
      session.setPreferences({ map: !store.map });
      return true;
    case 'n':
      session.setPreferences({ metronome: !store.metronome });
      return true;
    case 'c':
      session.setPreferences({ countIn: !store.countIn });
      return true;
    default:
      return false;
  }
}

export function installShortcuts(session: Session): () => void {
  const onKeydown = (event: KeyboardEvent) => {
    // El mástil de velocidad usa las flechas cuando tiene el foco.
    if (event.defaultPrevented) return;
    const handled = session.store.info ? handleShortcut(event, session) : handleHome(event);
    if (handled) event.preventDefault();
  };
  // Tras un clic de ratón el botón suelta el foco; si no, Espacio lo repetiría en vez de dar play.
  const onClick = (event: PointerEvent) => {
    // Se mira el foco y no event.target: el icono pulsado puede haber salido ya del documento.
    const focused = document.activeElement;
    // El menú que abrió ese clic ya tomó el foco: se queda con él.
    const inMenu = focused?.closest('[role=menu]');
    if (event.detail > 0 && focused instanceof HTMLButtonElement && !inMenu) focused.blur();
    if (event.isTrusted && event.pointerType && isChoice(focused)) (focused as HTMLElement).blur();
  };
  window.addEventListener('keydown', onKeydown);
  window.addEventListener('click', onClick);
  return () => {
    window.removeEventListener('keydown', onKeydown);
    window.removeEventListener('click', onClick);
  };
}
