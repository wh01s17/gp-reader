import { VOICES } from '../domain/editing';
import { stepSpeed } from '../domain/speed';
import type { Editor } from '../editing/editor';
import type { Session } from './session';

type Action = (editor: Editor, session: Session) => void;

/** Las teclas de Guitar Pro. Con Alt o Ctrl van aparte. */
const KEYS: Record<string, Action> = {
  ArrowLeft: (editor) => editor.moveBeat(-1),
  ArrowRight: (editor) => editor.moveBeat(1),
  ArrowUp: (editor) => editor.moveUpDown(-1),
  ArrowDown: (editor) => editor.moveUpDown(1),
  Enter: (editor) => editor.writeHere(),
  '#': (editor) => editor.setAlter(1),
  Home: (editor) => editor.toStart(),
  End: (editor) => editor.toEnd(),
  Delete: (editor) => editor.deleteNote(),
  Backspace: (editor) => editor.deleteNote(),
  Insert: (editor) => editor.insertBeat(),
  h: (editor) => editor.toggleEffect('hammer'),
  b: (editor) => editor.toggleEffect('bend'),
  g: (editor) => editor.toggleEffect('grace'),
  s: (editor) => editor.toggleEffect('slide'),
  v: (editor) => editor.toggleEffect('vibrato'),
  i: (editor) => editor.toggleEffect('letRing'),
  p: (editor) => editor.toggleEffect('palmMute'),
  x: (editor) => editor.toggleEffect('dead'),
  o: (editor) => editor.toggleEffect('ghost'),
  r: (editor) => editor.rest(),
  l: (editor) => editor.tie(),
  q: (editor) => editor.setVoice((editor.cursor.voice + 1) % VOICES),
  '+': (editor) => editor.stepDuration(1),
  '=': (editor) => editor.stepDuration(1),
  '-': (editor) => editor.stepDuration(-1),
  '.': (editor) => editor.toggleDot(),
  '/': (editor) => editor.toggleTriplet(),
  '[': (editor) => editor.bars.toggleRepeatStart(),
  ']': (editor) => editor.bars.toggleRepeatEnd(),
};

const CTRL_KEYS: Record<string, Action> = {
  ArrowLeft: (editor) => editor.moveBar(-1),
  ArrowRight: (editor) => editor.moveBar(1),
  Insert: (editor) => editor.insertBar(),
  Delete: (editor) => editor.deleteBeat(),
  Backspace: (editor) => editor.deleteBeat(),
  c: (_, session) => session.copyBars(),
  x: (_, session) => session.copyBars({ cut: true }),
  v: (_, session) => session.pasteBars(false),
  a: (editor) => editor.chooseAll(),
  z: (editor) => editor.undo(),
  Z: (editor) => editor.redo(),
  y: (editor) => editor.redo(),
};

const ALT_KEYS: Record<string, Action> = {
  ArrowUp: (editor) => editor.shift(-1),
  ArrowDown: (editor) => editor.shift(1),
  s: (editor) => editor.toggleEffect('shift'),
};

/** Con Mayús, moverse elige los tiempos de entre medio. */
const extending =
  (move: (editor: Editor) => void): Action =>
  (editor) =>
    editor.extend(() => move(editor));
const SHIFT_KEYS: Record<string, Action> = {
  ArrowLeft: extending((editor) => editor.moveBeat(-1)),
  ArrowRight: extending((editor) => editor.moveBeat(1)),
  Home: extending((editor) => editor.toStart()),
  End: extending((editor) => editor.toEnd()),
};
const CTRL_SHIFT_KEYS: Record<string, Action> = {
  ArrowLeft: extending((editor) => editor.moveBar(-1)),
  ArrowRight: extending((editor) => editor.moveBar(1)),
};

/** De Do a Si, como se nombran en casi todos los programas de notación. */
const LETTERS = 'cdefgab';

/** Mientras el editor carga todavía no hay cursor: manda lo que se ve. */
function writesLetters({ store }: Session): boolean {
  if (store.edit) return store.edit.cursor.on === 'staff' && !store.edit.drums;
  const kind = store.tracks[store.track]?.kind;
  if (kind === 'percussion') return false;
  return store.sheetNotation === 'score' || kind !== 'stringed';
}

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
  const { key, shiftKey, timeStamp } = event;
  // En teclados que escriben [ y ] con AltGr, Windows la informa como Ctrl y Alt juntas.
  const typed = key === '[' || key === ']';
  const ctrlKey = event.ctrlKey && !typed;
  const altKey = event.altKey && !typed;
  if (altKey && (ctrlKey || shiftKey)) return false;
  if (altKey && changeSpeed(key, session)) return true;
  // Con un panel abierto, Escape lo cierra a él y se sigue editando.
  const paneled = key === 'Escape' && document.querySelector(':popover-open');
  if (key === 'Escape' && !paneled && !session.store.fullScreen) {
    // Primero suelta lo elegido; otra vez, sale.
    if (session.store.edit?.chosen) session.edit((editor) => editor.release());
    else void session.setEditing(false);
    return true;
  }
  // En un botón, Enter es del botón.
  if (key === 'Enter' && event.target instanceof Element && event.target.closest('button, a'))
    return false;
  const plain = !ctrlKey && !altKey;
  // Sonando, las flechas recorren la canción.
  if (session.store.playing && /^(Arrow(Left|Right)|Home|End)$/.test(key)) return false;
  if (plain && /^\d$/.test(key)) {
    session.edit((editor) => editor.typeDigit(Number(key), timeStamp));
    return true;
  }
  const degree = plain && !shiftKey && key.length === 1 ? LETTERS.indexOf(key.toLowerCase()) : -1;
  if (degree >= 0 && writesLetters(session)) {
    session.edit((editor) => editor.writeLetter(degree));
    return true;
  }
  const held = ctrlKey ? CTRL_SHIFT_KEYS : SHIFT_KEYS;
  const action =
    (shiftKey ? held[key] : undefined) ?? (ctrlKey ? CTRL_KEYS : altKey ? ALT_KEYS : KEYS)[key];
  if (!action) return false;
  // Texto elegido en la página: copiar es del navegador.
  if (ctrlKey && key === 'c' && getSelection()?.toString()) return false;
  session.edit((editor) => action(editor, session));
  return true;
}
