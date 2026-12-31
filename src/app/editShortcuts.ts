import { stepSpeed } from '../domain/speed';
import type { Editor } from '../editing/editor';
import type { Session } from './session';

type Action = (editor: Editor) => void;

/** Las teclas de Guitar Pro. Con Alt o Ctrl van aparte. */
const KEYS: Record<string, Action> = {
  ArrowLeft: (editor) => editor.moveBeat(-1),
  ArrowRight: (editor) => editor.moveBeat(1),
  ArrowUp: (editor) => editor.moveString(-1),
  ArrowDown: (editor) => editor.moveString(1),
  Home: (editor) => editor.toStart(),
  End: (editor) => editor.toEnd(),
  Delete: (editor) => editor.deleteNote(),
  Backspace: (editor) => editor.deleteNote(),
  Insert: (editor) => editor.insertBeat(),
  i: (editor) => editor.insertBeat(),
  r: (editor) => editor.rest(),
  l: (editor) => editor.tie(),
  '+': (editor) => editor.stepDuration(1),
  '=': (editor) => editor.stepDuration(1),
  '-': (editor) => editor.stepDuration(-1),
  '.': (editor) => editor.toggleDot(),
  '/': (editor) => editor.toggleTriplet(),
};

const CTRL_KEYS: Record<string, Action> = {
  ArrowLeft: (editor) => editor.moveBar(-1),
  ArrowRight: (editor) => editor.moveBar(1),
  Insert: (editor) => editor.insertBar(),
  Delete: (editor) => editor.deleteBeat(),
  Backspace: (editor) => editor.deleteBeat(),
  z: (editor) => editor.undo(),
  Z: (editor) => editor.redo(),
  y: (editor) => editor.redo(),
};

const ALT_KEYS: Record<string, Action> = {
  ArrowUp: (editor) => editor.shiftString(-1),
  ArrowDown: (editor) => editor.shiftString(1),
};

/** Escribiendo música, `-`, `+` y `0` son de las notas: la velocidad queda en Alt. */
function changeSpeed(key: string, session: Session): boolean {
  if (key === '0') session.setSpeed(1);
  else if (key === '-') session.setSpeed(stepSpeed(session.store.speed, -1));
  else if (key === '+' || key === '=') session.setSpeed(stepSpeed(session.store.speed, 1));
  else return false;
  return true;
}

/** Lo que no es de la edición sigue siendo de la práctica. */
export function handleEditShortcut(event: KeyboardEvent, session: Session): boolean {
  const { key, ctrlKey, altKey, shiftKey, timeStamp } = event;
  if (altKey && (ctrlKey || shiftKey)) return false;
  if (altKey && changeSpeed(key, session)) return true;
  if (key === 'Escape' && !session.store.fullScreen) {
    void session.setEditing(false);
    return true;
  }
  const plain = !ctrlKey && !altKey;
  // Sonando, las flechas recorren la canción.
  if (session.store.playing && /^(Arrow(Left|Right)|Home|End)$/.test(key)) return false;
  if (plain && /^\d$/.test(key)) {
    session.edit((editor) => editor.typeDigit(Number(key), timeStamp));
    return true;
  }
  const action = (ctrlKey ? CTRL_KEYS : altKey ? ALT_KEYS : KEYS)[key];
  if (!action) return false;
  session.edit(action);
  return true;
}
