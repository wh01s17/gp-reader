import { type InjectionKey, inject, watch } from 'vue';
import { normalizeRange, rangeContains } from '../domain/bars';
import type { WrongBar } from '../domain/editing';
import { FIGURE_VALUES, type NewSong, toAlphaTex, untitled } from '../domain/newSong';
import { findScales, type ScaleMatch } from '../domain/scaleFinder';
import type { ScaleChoice } from '../domain/scales';
import { nextSection } from '../domain/sections';
import { SHEET_STYLE_KEYS } from '../domain/sheetStyle';
import { songId } from '../domain/songId';
import { clampSpeed, stepSpeed } from '../domain/speed';
import { rangeInSong, type TabView, tabAfterClosing, tabBeside, tabId } from '../domain/tabs';
import { themeOf } from '../domain/themes';
import { DEFAULT_TRAINER, normalizeTrainer, speedAfterLaps } from '../domain/trainer';
import { clampTranspose, totalTranspose } from '../domain/transpose';
import { sameTuning, tuningChange } from '../domain/tunings';
import {
  type BarRange,
  type InstrumentView,
  LoadError,
  NEW_MIX,
  type Section,
  type TrackMix,
  type TrainerConfig,
} from '../domain/types';
import type { Notation } from '../domain/view';
import type { Editor } from '../editing/editor';
import type { TrackSetup } from '../editing/trackEditor';
import type { EngineEvents, ScoreEngine, SheetView } from '../engine/types';
import { readDraft } from '../storage/library';
import { type Preferences, readPreferences, writePreferences } from '../storage/preferences';
import { readSongSettings, writeSongSettings } from '../storage/songSettings';
import { useLibraryStore } from '../store/library';
import { usePracticeStore } from '../store/practice';
import { applyTheme } from '../ui/applyTheme';
import { onPhone } from '../ui/phone';
import { saveFile } from '../ui/saveFile';
import { setUiSize, uiScale } from '../ui/uiScale';
import { addInstrument, createArranging } from './arranging';
import { createEditing, type EditedDocument } from './editing';
import { createFullScreen } from './fullScreen';
import { createMidiInput } from './midiInput';
import { createRecordings } from './recording';
import { createSoundBank } from './soundBank';

type PositionListener = (position: EngineEvents['position']) => void;
type InstrumentListener = (view: InstrumentView) => void;

/** Lo que cada pestaña recuerda mientras está abierta. */
interface Practice {
  mixes: TrackMix[];
  transpose: number;
  track: number;
  shown: number[];
  orchestra: boolean;
  arranged: boolean;
  speed: number;
  bar: number;
  /** Lugar exacto; si falta, el inicio de `bar`. */
  tick: number | null;
  loop: BarRange | null;
  loopOn: boolean;
  scale: ScaleChoice | null;
  trainer: TrainerConfig;
  trainerOn: boolean;
  laps: number;
}

interface OpenDocument extends EditedDocument {
  songId: string;
  /** El archivo completo, también en un fragmento. */
  bytes: Uint8Array;
  practice: Partial<Practice>;
}

/** Une el motor con el store. Es el único lugar que decide qué pasa con cada acción. */
export function createSession() {
  const store = usePracticeStore();
  const library = useLibraryStore();
  const positionListeners = new Set<PositionListener>();
  const instrumentListeners = new Set<InstrumentListener>();
  let lastInstrumentView: InstrumentView | null = null;
  let engine: ScoreEngine | null = null;
  const documents = new Map<string, OpenDocument>();
  const fullScreen = createFullScreen(store);
  const soundBank = createSoundBank(store, () => engine);
  const recording = createRecordings(
    store,
    () => engine,
    () => editing.scheduleDraft(),
  );
  const editing = createEditing(
    store,
    () => engine,
    () => (store.tab === null ? undefined : documents.get(store.tab)),
    (track, bar) => {
      if (track !== store.track) setActiveTrack(track);
      if (store.loopOn && store.loop && !rangeContains(store.loop, bar)) setLoopOn(false);
    },
    (arrangement) => arranging.arrange(arrangement),
  );
  const arranging = createArranging(
    store,
    () => engine,
    (index) => sendMix(index),
  );
  let resolveEngine: (engine: ScoreEngine) => void = () => {};
  let engineReady = new Promise<ScoreEngine>((resolve) => {
    resolveEngine = resolve;
  });

  // Antes de que cargue el motor, para que el inicio salga con sus colores.
  setPreferences(readPreferences());

  async function mount(host: HTMLElement, scrollParent: HTMLElement): Promise<void> {
    const { AlphaTabEngine } = await import('../engine/alphaTabEngine');
    if (!host.isConnected) return;
    engine = new AlphaTabEngine(host, scrollParent, onPhone());
    engine.on('ready', (ready) => {
      store.ready = ready;
    });
    engine.on('state', (state) => {
      store.playing = state === 'playing';
    });
    engine.on('position', (position) => {
      // Solo cambia al pasar de compás o de tempo; el resto se pinta de forma imperativa.
      store.bar = position.barIndex;
      if (position.tempo > 0) store.tempo = position.tempo;
      for (const fn of positionListeners) fn(position);
    });
    engine.on('instrumentView', (view) => {
      lastInstrumentView = view;
      for (const fn of instrumentListeners) fn(view);
    });
    engine.on('beatClicked', ({ barIndex, tick }) => {
      if (store.loopOn && store.loop && !rangeContains(store.loop, barIndex)) setLoopOn(false);
      engine?.seekTick(tick);
    });
    engine.on('editPicked', ({ place, extend }) => {
      if (!store.shown.includes(place.track)) return;
      editing.withEditor((editor) =>
        extend ? editor.extend(() => editor.pick(place)) : editor.pick(place),
      );
    });
    engine.on('editDragged', ({ from, to }) => {
      if (store.shown.includes(from.track))
        editing.withEditor((editor) => editor.pickBetween(from, to));
    });
    engine.on('wrongBars', (wrong) => {
      store.wrongBars = wrong;
    });
    engine.on('edited', ({ info, tracks }) => {
      store.info = info;
      store.tracks = tracks;
      // Al cambiar la afinación de la canción, la de práctica se deja de lado.
      tracks.forEach(({ tuning, writtenTuning }, i) => {
        const mix = store.mixes[i];
        if (mix?.tuning && sameTuning(tuning, writtenTuning)) mix.tuning = null;
      });
      // Se borraron compases que el bucle necesitaba.
      if (store.loop && store.loop.end >= info.barCount) clearSelection();
    });
    engine.on('barsSelected', ({ start, end, track }) => {
      setLoop(start, end);
      if (store.editing) editing.withEditor((e) => e.moveTo({ track, bar: start, beat: 0 }));
    });
    engine.on('loopCompleted', () => {
      if (!store.trainerOn) return;
      store.laps += 1;
      applySpeed(speedAfterLaps(store.trainer, store.laps));
    });
    engine.on('error', (error) => {
      store.error = error.message;
    });
    setPreferences(readPreferences());
    resolveEngine(engine);
    void soundBank.restoreSoundBank();
    if (store.midiInput) void midiInput.restore();
  }

  function unmount(): void {
    midiInput.disconnect();
    engine?.destroy();
    engine = null;
    // Sin motor no hay canción abierta: también pasa al recargar módulos en desarrollo.
    store.$reset();
    documents.clear();
    engineReady = new Promise((resolve) => {
      resolveEngine = resolve;
    });
  }

  /** Las aperturas y los cambios de pestaña van de a uno: dos cargas a la vez mezclarían sus ajustes. */
  let pending: Promise<unknown> = Promise.resolve();
  function inTurn(task: () => Promise<void>): Promise<void> {
    const turn = pending.then(async () => {
      store.loading = true;
      store.error = null;
      try {
        await task();
      } catch (error) {
        store.error =
          error instanceof LoadError
            ? error.message
            : 'No se pudo abrir el archivo. Inténtalo otra vez.';
      } finally {
        store.loading = false;
      }
    });
    pending = turn;
    return turn;
  }

  /** Lo que hay que reponer al volver a la pestaña que se ve ahora. */
  function currentPractice(before?: Partial<Practice>): Practice {
    // Recién abierta el motor aún no llegó a su lugar: vale el que tenía.
    const tick = engine?.currentTick() ?? before?.tick ?? null;
    const bar = engine?.currentTick() == null ? (before?.bar ?? store.bar) : store.bar;
    const { mixes, transpose, track, shown, orchestra, arranged, speed, loop, loopOn } = store;
    const { trainer, trainerOn, laps, scale } = store;
    // Copia: el store sigue cambiando.
    return JSON.parse(
      JSON.stringify({
        ...{ mixes, transpose, track, shown, orchestra, arranged, speed, loop, loopOn },
        ...{ trainer, trainerOn, laps, scale },
        bar,
        tick,
      }),
    );
  }

  /** Muestra una pestaña, nueva o ya abierta. Si falla, todo queda como estaba. */
  async function show(tab: TabView, document: OpenDocument, after?: string | null): Promise<void> {
    const target = await engineReady;
    const { practice } = document;
    const leaving = store.tab === null ? undefined : documents.get(store.tab);
    const left = leaving && currentPractice(leaving.practice);
    const wanted = [...new Set([practice.track ?? 0, ...(practice.shown ?? [])])].sort(
      (a, b) => a - b,
    );
    editing.leave();
    await editing.flushDraft();
    // Antes de cargar: después el motor ya tiene la otra.
    if (leaving?.editor) leaving.kept = target.keep();
    recording.leave();
    const orchestra = Boolean(practice.orchestra);
    const loading = () => {
      target.setSheetView(sheetView(orchestra), null);
      return target.load(
        document.kept ?? document.draft ?? document.bytes,
        wanted,
        tab.range,
        practice.mixes?.map((mix) => mix.tuning),
      );
    };
    const { info, tracks } = await loading().catch((error) => {
      // Sigue a la vista la de antes, como se veía.
      target.setSheetView(sheetView(store.orchestra), null);
      throw error;
    });
    exporting?.abort();
    if (leaving && left) leaving.practice = left;

    const track = tracks[practice.track ?? 0] ? (practice.track ?? 0) : 0;
    const loop = practice.loop
      ? normalizeRange(practice.loop.start, practice.loop.end, info.barCount)
      : null;
    const bar = Math.min(practice.bar ?? 0, info.barCount - 1);
    const loopOn = Boolean(loop && practice.loopOn);
    documents.set(tab.id, document);
    const tabs = [...store.tabs];
    if (!tabs.some((t) => t.id === tab.id)) {
      const place = tabs.findIndex((t) => t.id === after);
      tabs.splice(place < 0 ? tabs.length : place + 1, 0, tab);
    }
    store.$patch({
      tabs,
      tab: tab.id,
      songId: tab.range ? null : document.songId,
      barMenu: null,
      info,
      tracks,
      mixes: tracks.map((_, i) => practice.mixes?.[i] ?? { ...NEW_MIX }),
      transpose: practice.transpose ?? 0,
      track,
      shown: wanted.some((i) => tracks[i]) ? wanted.filter((i) => tracks[i]) : [0],
      orchestra,
      arranged: Boolean(practice.arranged),
      playing: false,
      speed: practice.speed ?? 1,
      tempo: info.tempo,
      bar,
      loop,
      loopOn,
      trainer: practice.trainer ?? { ...DEFAULT_TRAINER },
      trainerOn: Boolean(loopOn && practice.trainerOn),
      laps: practice.laps ?? 0,
      scale: practice.scale ?? null,
      edited: document.editor?.edited ?? Boolean(document.draft),
      draft: null,
      saveMessage: null,
    });
    store.mixes.forEach((mix, i) => {
      const { mute, solo, balance, program } = mix;
      const changed = mute || solo || balance !== null || program !== null;
      if (changed || volumeOf(mix) !== 1 || transposeOf(i)) sendMix(i);
    });
    setFollowing(true);
    target.setActiveTrack(track);
    target.setSpeed(store.speed);
    target.setLoop(store.loopOn ? loop : null);
    if (practice.tick == null) target.seekBar(bar);
    else target.seekTick(practice.tick);
    // Sin esperarla: la canción ya se puede tocar, y se puede pasar a otra pestaña.
    void recording.restore(store.songId, Boolean(document.draft || document.editor?.edited));
  }

  async function showOpen(id: string): Promise<void> {
    const tab = store.tabs.find((t) => t.id === id);
    const document = documents.get(id);
    if (tab && document && id !== store.tab) await show(tab, document);
  }

  /** Con `fileName` se guarda en la biblioteca. Si ya está abierta, va a su pestaña. */
  function open(source: Blob, fileName?: string): Promise<void> {
    return inTurn(async () => {
      const bytes = new Uint8Array(await source.arrayBuffer());
      const id = songId(bytes);
      if (documents.has(id)) await showOpen(id);
      else {
        const { volumes, balances, programs, transposes, tunings, ...saved } = readSongSettings(id);
        const lists = [volumes, balances, programs, transposes, tunings];
        const count = Math.max(...lists.map((list) => list?.length ?? 0));
        const mixes = Array.from({ length: count }, (_, i) => ({
          mute: false,
          solo: false,
          volume: volumes?.[i] ?? 1,
          balance: balances?.[i] ?? null,
          program: programs?.[i] ?? null,
          transpose: transposes?.[i] ?? 0,
          tuning: tunings?.[i] ?? null,
        }));
        const title = fileName?.replace(/\.[^.]+$/, '') ?? 'Sin título';
        const tabView = { id, title, range: null };
        const document = { songId: id, bytes, practice: { ...saved, mixes } };
        const draft = await readDraft(id).catch(() => undefined);
        await show(tabView, { ...document, draft }).catch((error) => {
          // Los cambios guardados no se pueden leer: queda el archivo, que siempre está.
          if (!draft) throw error;
          return show(tabView, document);
        });
        // El título de la canción se conoce al leerla.
        const tab = store.tabs.find((t) => t.id === id);
        if (tab && store.info?.title) tab.title = store.info.title;
      }
      const title = store.tabs.find((t) => t.id === id)?.title ?? '';
      if (fileName) void library.save({ id, title, artist: store.info?.artist ?? '' }, bytes);
    });
  }

  /** Abre esos compases en una pestaña propia, con la mezcla y la velocidad que hay ahora. */
  function openExcerpt(range: BarRange): Promise<void> {
    return inTurn(async () => {
      const tab = store.tabs.find((t) => t.id === store.tab);
      const source = tab && documents.get(tab.id);
      if (!tab || !source) return;
      const part = rangeInSong(range, tab.range);
      const id = tabId(source.songId, part);
      // Con cambios, el fragmento que ya estaba abierto quedó atrás.
      const edited = store.edited && !tab.range;
      if (documents.has(id) && !edited) return showOpen(id);
      const bytes = (edited && engine?.saveGp()?.bytes) || source.bytes;
      const start = { bar: 0, tick: null, loop: null, loopOn: false, trainerOn: false, laps: 0 };
      await show(
        { id, title: tab.title, range: part },
        {
          songId: source.songId,
          bytes,
          practice: { ...currentPractice(source.practice), ...start },
        },
        tab.id,
      );
    });
  }

  /** Vuelve al archivo tal como se abrió. */
  function revertEdits(): Promise<void> {
    return inTurn(async () => {
      const tab = store.tabs.find((t) => t.id === store.tab);
      const document = tab && !tab.range && documents.get(tab.id);
      if (!tab || !document) return;
      await editing.discard();
      const { songId, bytes } = document;
      const { mixes, shown, track, arranged, ...practice } = currentPractice(document.practice);
      // Con otras pistas u otro orden, la mezcla caería en instrumentos equivocados.
      const same = arranged ? {} : { mixes, shown, track };
      await show(tab, { songId, bytes, practice: { ...practice, ...same } });
    });
  }

  /** La última no se cierra: siempre queda una canción a la vista. */
  function closeTab(id: string): Promise<void> {
    return inTurn(async () => {
      const next = tabAfterClosing(store.tabs, id);
      if (!next) return;
      if (id === store.tab) await showOpen(next);
      store.tabs = store.tabs.filter((tab) => tab.id !== id);
      documents.delete(id);
    });
  }

  function stepTab(direction: 1 | -1): void {
    const id = tabBeside(store.tabs, store.tab, direction);
    if (id) void inTurn(() => showOpen(id));
  }

  /** Sobre lo elegido, salvo que se señale un compás de afuera: entonces, solo ese. */
  function openBarMenu(x: number, y: number, bar?: number): void {
    if (!store.info) return;
    const { loop } = store;
    const pointed = bar === undefined ? null : engine?.placeFromPoint(x, y);
    // El cursor va donde se hizo clic, como en cualquier editor.
    // Con tiempos elegidos se queda: el menú es para ellos.
    if (pointed && store.editing && !store.edit?.chosen) {
      const { others: _, exact: __, ...place } = pointed;
      editing.withEditor((editor) => editor.moveTo(place));
    }
    const { track, staff } = pointed ?? store.edit?.cursor ?? { track: store.track, staff: 0 };
    const range =
      loop && (bar === undefined || rangeContains(loop, bar))
        ? { ...loop }
        : { start: bar ?? store.bar, end: bar ?? store.bar };
    store.barMenu = { range, x, y, at: { track, staff, bar: bar ?? range.start } };
    engine?.highlight(range);
  }

  function closeBarMenu(): void {
    if (!store.barMenu) return;
    store.barMenu = null;
    engine?.highlight(null);
  }

  function clearSelection(): void {
    setLoopOn(false);
    store.loop = null;
  }

  async function openSaved(id: string): Promise<void> {
    const bytes = await library.read(id);
    if (bytes) await open(new Blob([bytes]), library.songs.find((song) => song.id === id)?.title);
    else store.error = 'Esa canción ya no está guardada. Ábrela otra vez desde su archivo.';
  }

  /** `speed`: la que se ve en el inicio. Vale más que la de la última vez. */
  async function openExercise(speed = 1): Promise<void> {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}ejercicio.alphatex`);
      if (!response.ok) throw new Error(String(response.status));
      await open(await response.blob());
      if (!store.error) setSpeed(speed);
    } catch {
      store.error = 'No se pudo cargar el ejercicio. Revisa tu conexión.';
    }
  }

  /** Va a corregir un compás: el cursor queda donde falta la música. */
  async function fixBar({ track, staff, bar, voice }: WrongBar): Promise<void> {
    await editing.setEditing(true);
    editing.withEditor((editor) =>
      editor.moveTo({ track, staff, bar, voice, beat: Number.MAX_SAFE_INTEGER }),
    );
  }

  /** Crea la canción, la guarda entre las recientes y deja todo listo para escribir. */
  async function createSong(song: NewSong): Promise<void> {
    const title = song.title.trim() || untitled(library.songs.map((saved) => saved.title));
    const tex = toAlphaTex({ ...song, title }, `${Date.now()}-${Math.random()}`);
    await open(new Blob([tex]), title);
    if (store.error) return;
    if (song.ensemble !== 'band') setOrchestra(true);
    const kind = store.tracks[0]?.kind;
    // Sin cuerdas se escribe tocando las teclas.
    if (kind === 'pitched' && !store.keyboard) setPreferences({ keyboard: true });
    await editing.setEditing(true);
    editing.withEditor((editor) => editor.setValue(FIGURE_VALUES[song.figure]));
  }

  function togglePlay(): void {
    if (!engine || !store.ready) return;
    if (store.playing) engine.pause();
    else {
      setFollowing(true);
      engine.play();
    }
  }

  const midiInput = createMidiInput(
    store,
    // La tecla es lo que se oye; se escribe sin transponer.
    (midi) => moveCursor((editor) => editor.pressKey(midi - transposeOf(store.track))),
    () => moveCursor((editor) => editor.releaseKeys()),
  );
  async function setMidiInput(on: boolean): Promise<void> {
    if (!on) midiInput.disconnect();
    else if (!(await midiInput.connect())) return;
    setPreferences({ midiInput: on });
  }

  function pause(): void {
    if (store.playing) engine?.pause();
  }

  /** La canción se calla: el micrófono también la oiría. */
  function openTuner(): void {
    pause();
    store.tuner = true;
  }

  /** Editando en pausa, los controles de siempre mueven el cursor de escribir. */
  function moveCursor(work: (editor: Editor) => void): boolean {
    if (!store.editing || store.playing) return false;
    editing.withEditor(work);
    return true;
  }

  function toStart(): void {
    setFollowing(true);
    if (moveCursor((editor) => editor.toStart())) return;
    engine?.seekBar(store.loopOn && store.loop ? store.loop.start : 0);
  }

  function playFromStart(): void {
    if (!engine || !store.ready) return;
    toStart();
    if (!store.playing) engine.play();
  }

  /** A diferencia de la pausa, detener deja preparado el inicio del tramo. */
  function stopPlayback(): void {
    if (!engine || !store.ready) return;
    if (store.playing) engine.pause();
    toStart();
  }

  /** Sonando salta de compás en compás: una nota sería demasiado poco para notarlo. */
  function step(direction: 1 | -1, byBar = false): void {
    setFollowing(true);
    if (moveCursor((editor) => (byBar ? editor.moveBar(direction) : editor.moveBeat(direction))))
      return;
    engine?.step(byBar || store.playing ? 'bar' : 'beat', direction);
  }

  /** Va a la sección y la deja elegida como tramo: con el bucle activo, pasa a repetirla. */
  function goToSection(section: Section, tick?: number): void {
    if (!engine || !store.ready) return;
    setFollowing(true);
    store.loop = { start: section.start, end: section.end };
    if (store.loopOn) engine.setLoop(store.loop);
    if (moveCursor((editor) => editor.moveTo({ bar: section.start, beat: 0 }))) return;
    if (tick === undefined) engine.seekBar(section.start);
    else engine.seekTick(tick);
  }

  function stepSection(direction: 1 | -1): void {
    const section = nextSection(store.info?.sections ?? [], store.bar, direction);
    if (section) goToSection(section);
  }

  function toEnd(): void {
    if (!store.info) return;
    setFollowing(true);
    if (moveCursor((editor) => editor.toEnd())) return;
    engine?.seekBar(store.loopOn && store.loop ? store.loop.end : store.info.barCount - 1);
  }

  function goToBar(barIndex: number, tick?: number): void {
    if (!engine || !store.ready || !store.info) return;
    if (!Number.isInteger(barIndex) || barIndex < 0 || barIndex >= store.info.barCount) return;
    setFollowing(true);
    if (store.loopOn && store.loop && !rangeContains(store.loop, barIndex)) setLoopOn(false);
    if (moveCursor((editor) => editor.moveTo({ bar: barIndex, beat: 0 }))) return;
    if (tick === undefined) engine.seekBar(barIndex);
    else engine.seekTick(tick);
  }

  let lastSought = -1;
  /** Salta al compás de ese momento. Al arrastrar llega muchas veces por compás: se busca una sola. */
  function seekNear(tick: number): void {
    if (!engine || !store.ready) return;
    const { barIndex, start } = engine.barAt(tick);
    if (start === lastSought && barIndex === store.bar) return;
    lastSought = start;
    goToBar(barIndex, start);
  }

  function applySpeed(speed: number): void {
    store.speed = clampSpeed(speed);
    engine?.setSpeed(store.speed);
  }

  /** Cambiar la velocidad a mano siempre gana: detiene el entrenador. */
  function setSpeed(speed: number): void {
    store.trainerOn = false;
    applySpeed(speed);
  }

  function setLoop(a: number, b: number): void {
    if (!store.info) return;
    store.loop = normalizeRange(a, b, store.info.barCount);
    setLoopOn(true);
  }

  function setLoopOn(on: boolean): void {
    if (!store.info) return;
    if (on && !store.loop) store.loop = { start: store.bar, end: store.bar };
    store.loopOn = on;
    if (!on) store.trainerOn = false;
    engine?.setLoop(on ? store.loop : null);
    if (on && store.loop && !rangeContains(store.loop, store.bar))
      engine?.seekBar(store.loop.start);
  }

  function setTrainerOn(on: boolean): void {
    if (!store.info) return;
    if (on) {
      if (!store.loopOn) setLoopOn(true);
      store.laps = 0;
      applySpeed(store.trainer.from);
    }
    store.trainerOn = on;
  }

  function setTrainer(change: Partial<TrainerConfig>): void {
    store.trainer = normalizeTrainer({ ...store.trainer, ...change });
    if (!store.trainerOn) return;
    store.laps = 0;
    applySpeed(store.trainer.from);
  }

  function selectTrack(index: number): void {
    if (!store.tracks[index] || index === store.track) return;
    setActiveTrack(index);
    if (store.shown.includes(index)) return;
    if (store.orchestra) toggleShown(index);
    else showTracks([index]);
  }

  function setActiveTrack(index: number): void {
    store.track = index;
    engine?.setActiveTrack(index);
    editing.withEditor((editor) => {
      if (editor.cursor.track !== index) editor.moveTo({ track: index, staff: 0 });
    });
  }

  function showTracks(indexes: number[]): void {
    store.shown = indexes;
    engine?.showTracks(indexes);
  }

  /** Agrega o quita una pista de la hoja. Siempre queda al menos una. */
  function toggleShown(index: number): void {
    if (!store.tracks[index]) return;
    const shown = store.shown.includes(index)
      ? store.shown.filter((i) => i !== index)
      : [...store.shown, index].sort((a, b) => a - b);
    const [first] = shown;
    if (first === undefined) return;
    if (!shown.includes(store.track)) setActiveTrack(first);
    showTracks(shown);
  }

  const sheetView = (orchestra: boolean): SheetView => ({
    orchestra,
    notation: orchestra ? store.orchestraNotation : store.notation,
    scale: (orchestra ? store.orchestraZoom : store.zoom) * uiScale(),
  });

  /** Todos los instrumentos a la vez. Al salir queda el elegido. */
  function setOrchestra(on: boolean): void {
    if (!store.info || on === store.orchestra) return;
    store.orchestra = on;
    store.shown = on ? store.tracks.map((track) => track.index) : [store.track];
    engine?.setSheetView(sheetView(on), store.shown);
    editing.withEditor((editor) => editor.setNotation(store.sheetNotation));
  }

  /** De la hoja que se ve: la de orquesta recuerda lo suyo. */
  const setNotation = (notation: Notation) =>
    setPreferences(store.orchestra ? { orchestraNotation: notation } : { notation });
  const setZoom = (zoom: number) =>
    setPreferences(store.orchestra ? { orchestraZoom: zoom } : { zoom });

  const volumeOf = (mix: TrackMix) => mix.volume * store.songVolume;
  /** Semitonos que se corre lo que se oye de una pista. */
  const transposeOf = (index: number) =>
    totalTranspose(store.tracks[index], store.mixes[index], store.transpose);
  function sendMix(index: number): void {
    const mix = store.mixes[index];
    if (mix)
      engine?.setTrackMix(index, {
        ...mix,
        volume: volumeOf(mix),
        transpose: transposeOf(index),
      });
  }

  function setMix(index: number, change: Partial<TrackMix>): void {
    // Las pistas que comparten canal MIDI cambian juntas: los botones deben decir lo que se oye.
    for (const i of [index, ...(store.tracks[index]?.sharesChannelWith ?? [])]) {
      const target = store.mixes[i];
      if (!target) continue;
      Object.assign(target, change);
      sendMix(i);
    }
  }

  function setTrackTuning(index: number, wanted: number[] | null): void {
    const mix = store.mixes[index];
    const track = store.tracks[index];
    if (!engine || !mix || !track) return;
    mix.tuning = tuningChange(track.writtenTuning, wanted);
    store.tracks = engine.setTuning(index, mix.tuning);
  }

  function setScale(scale: ScaleChoice | null): void {
    store.scale = scale;
    // Sin mástil ni teclado a la vista no habría dónde verla.
    if (scale && !store.neck && !store.keyboard) setPreferences({ neck: true });
  }

  /** Las escalas en que cabe lo que toca la pista elegida. */
  const matchScales = (range: BarRange | null): ScaleMatch[] =>
    engine ? findScales(engine.heardNotes(store.track, range)) : [];

  function toggleChord(): void {
    const chord = !store.chord;
    // Va junto al mástil o al teclado.
    setPreferences({ chord, ...(chord && !store.neck && !store.keyboard && { neck: true }) });
  }

  function setTranspose(semitones: number): void {
    store.transpose = clampTranspose(semitones);
    for (const i of store.mixes.keys()) sendMix(i);
  }

  function setPreferences(change: Partial<Preferences>): void {
    const before = store.sheetNotation;
    // Con un objeto, `$patch` mezcla los que van adentro: quitar un acento no tendría efecto.
    store.$patch((state) => {
      Object.assign(state, change);
    });
    if (change.theme) applyTheme(change.theme);
    if (change.uiSize !== undefined) setUiSize(change.uiSize);
    if (!engine) {
      writePreferences(store);
      return;
    }
    if (change.theme) engine.setTheme(themeOf(change.theme));
    const notation = store.sheetNotation;
    if (notation !== before || (change.notation && !store.info)) {
      engine.setNotation(notation);
      editing.withEditor((editor) => editor.setNotation(notation));
    }
    if (change.zoom !== undefined || change.orchestraZoom !== undefined)
      engine.setZoom(store.sheetZoom * uiScale());
    if (SHEET_STYLE_KEYS.some((key) => change[key] !== undefined)) {
      const { musicFont, tabDigits, tabRhythm, noteSpacing } = store;
      engine.setSheetStyle({ musicFont, tabDigits, tabRhythm, noteSpacing });
    }
    if (change.singleLine !== undefined) engine.setSingleLine(store.singleLine);
    if (change.songVolume !== undefined) for (const i of store.mixes.keys()) sendMix(i);
    if (change.recordingVolume !== undefined) engine.setRecordingVolume(store.recordingVolume);
    if (change.masterVolume !== undefined) engine.setMasterVolume(store.masterVolume);
    engine.setMetronome(store.metronome ? store.clickVolume : 0);
    engine.setCountIn(store.countIn ? store.clickVolume : 0);
    if (change.subdivision || change.accents)
      engine.setClicks(store.subdivision, { ...store.accents });
    writePreferences(store);
  }

  let exporting: AbortController | null = null;
  async function saveAudio(): Promise<void> {
    if (!engine || !store.info || exporting) return;
    exporting = new AbortController();
    const { signal } = exporting;
    const { title } = store.info;
    const tab = store.tabs.find((t) => t.id === store.tab);
    store.exporting = 0;
    try {
      const mixes = store.mixes.map((mix, i) => ({ ...mix, transpose: transposeOf(i) }));
      const loop = store.loopOn && store.loop ? { ...store.loop } : null;
      const onProgress = (fraction: number) => {
        if (!signal.aborted) store.exporting = fraction;
      };
      const wav = await engine.renderWav(mixes, loop, onProgress, signal);
      const excerpt = tab?.range ?? null;
      const range = loop ? rangeInSong(loop, excerpt) : excerpt;
      const part = range ? ` (${range.start + 1}-${range.end + 1})` : '';
      saveFile(wav, `${title || 'Sin título'}${part}.wav`);
    } catch {
      if (!signal.aborted) store.error = 'No se pudo exportar el audio. Inténtalo otra vez.';
    } finally {
      exporting = null;
      store.exporting = null;
    }
  }

  function setFollowing(following: boolean): void {
    if (store.following === following) return;
    store.following = following;
    engine?.setFollow(following);
  }

  const stopScaling = watch(uiScale, (scale) => engine?.setZoom(store.sheetZoom * scale));

  // Un archivo ajeno que solo se practica no se revisa: puede traer compases así a propósito.
  const stopChecking = watch(
    () => store.editing || store.edited,
    (on) => engine?.setBarChecks(on),
    { flush: 'sync' },
  );
  const stopSaving = watch(
    () => [
      store.songId,
      store.speed,
      store.track,
      store.bar,
      store.loop,
      store.loopOn,
      store.trainer,
      store.shown,
      store.orchestra,
      store.mixes.map((mix) => [mix.volume, mix.balance, mix.program, mix.transpose, mix.tuning]),
      store.transpose,
      store.scale,
    ],
    () => {
      // Quitada de recientes con la canción abierta: sus ajustes no deben volver.
      if (!store.songId || library.removed.includes(store.songId)) return;
      const { speed, track, shown, orchestra, bar, loop, loopOn, trainer, transpose, scale } =
        store;
      const volumes = store.mixes.map((mix) => mix.volume);
      const balances = store.mixes.map((mix) => mix.balance);
      const programs = store.mixes.map((mix) => mix.program);
      const transposes = store.mixes.map((mix) => mix.transpose);
      const tunings = store.mixes.map((mix) => mix.tuning);
      writeSongSettings(store.songId, {
        speed,
        track,
        shown,
        orchestra,
        arranged: store.arranged,
        bar,
        loop,
        loopOn,
        trainer,
        volumes,
        balances,
        programs,
        transpose,
        transposes,
        tunings,
        scale,
      });
    },
  );

  const onHide = () => {
    if (document.visibilityState === 'hidden') void editing.flushDraft();
  };
  document.addEventListener('visibilitychange', onHide);

  return {
    store,
    mount,
    unmount,
    dispose: () => {
      stopSaving();
      stopChecking();
      stopScaling();
      document.removeEventListener('visibilitychange', onHide);
      fullScreen.dispose();
      unmount();
    },
    openFile: (file: File) => open(file, file.name),
    openSaved,
    openExercise,
    createSong,
    fixBar,
    openExcerpt,
    setFullScreen: fullScreen.set,
    showTab: (id: string) => inTurn(() => showOpen(id)),
    closeTab,
    stepTab,
    openBarMenu,
    closeBarMenu,
    clearSelection,
    barFromPoint: (x: number, y: number) => engine?.barFromPoint(x, y) ?? null,
    dismissError: () => {
      store.error = null;
    },
    togglePlay,
    openTuner,
    pause,
    playFromStart,
    stopPlayback,
    recording,
    setMidiInput,
    goToBar,
    toStart,
    step,
    setSpeed,
    nudgeSpeed: (direction: 1 | -1) => setSpeed(stepSpeed(store.speed, direction)),
    setLoop,
    toggleLoop: () => setLoopOn(!store.loopOn),
    toggleTrainer: () => setTrainerOn(!store.trainerOn),
    setTrainer,
    selectTrack,
    toggleShown,
    setOrchestra,
    addInstrument: (program: number | 'drums') => addInstrument(editing, program),
    /** Lo que la canción dice del instrumento a la vista. El sonido de práctica lo taparía. */
    setUpTrack(change: TrackSetup): void {
      if (change.program !== undefined) setMix(store.track, { program: null });
      editing.withEditor((editor) => editor.tracks.setUp(change));
    },
    setNotation,
    setZoom,
    seekNear,
    goToSection,
    stepSection,
    toEnd,
    stepTrack: (direction: 1 | -1) => selectTrack(store.track + direction),
    playedBars: () => engine?.playedBars() ?? [],
    print: () => engine?.print(),
    setEditing: editing.setEditing,
    /** Una acción del editor, si está abierto. */
    edit: editing.withEditor,
    copyBars: editing.copyBars,
    pasteBars: editing.pasteBars,
    revertEdits,
    discardEdits: editing.discardAndLeave,
    saveGp: editing.saveGp,
    dismissSaveMessage: () => {
      store.saveMessage = null;
    },
    saveMidi: () => engine?.saveMidi(),
    saveAudio,
    cancelExport: () => exporting?.abort(),
    ticksOf: (range: BarRange) => engine?.ticksOf(range) ?? null,
    toggleMix: (index: number, key: 'mute' | 'solo') =>
      setMix(index, { [key]: !store.mixes[index]?.[key] }),
    setTrackVolume: (index: number, volume: number) => setMix(index, { volume }),
    setTrackBalance: (index: number, balance: number | null) => setMix(index, { balance }),
    setTrackProgram: (index: number, program: number | null) => setMix(index, { program }),
    setTrackTranspose: (index: number, semitones: number) =>
      setMix(index, { transpose: clampTranspose(semitones) }),
    setTranspose,
    setScale,
    matchScales,
    toggleChord,
    loadSoundBank: soundBank.loadSoundBank,
    resetSoundBank: soundBank.resetSoundBank,
    setTrackTuning,
    transposeOf,
    setPreferences,
    setFollowing,
    /** Avisa de inmediato con lo último, para quien se monta con la canción en pausa. */
    onInstrumentView(fn: InstrumentListener): () => void {
      instrumentListeners.add(fn);
      if (lastInstrumentView) fn(lastInstrumentView);
      return () => instrumentListeners.delete(fn);
    },
    onPosition(fn: PositionListener): () => void {
      positionListeners.add(fn);
      return () => positionListeners.delete(fn);
    },
  };
}

export type Session = ReturnType<typeof createSession>;
/** `Symbol.for`: al recargar en caliente, Vite puede dejar dos copias de este módulo a la vez. */
export const sessionKey: InjectionKey<Session> = Symbol.for('gp-reader:session');

export function useSession(): Session {
  const session = inject(sessionKey);
  if (!session) throw new Error('Session is not provided');
  return session;
}
