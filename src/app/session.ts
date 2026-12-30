import { type InjectionKey, inject, watch } from 'vue';
import { normalizeRange, rangeContains } from '../domain/bars';
import { nextSection } from '../domain/sections';
import { songId } from '../domain/songId';
import { clampSpeed, stepSpeed } from '../domain/speed';
import { themeOf } from '../domain/themes';
import { DEFAULT_TRAINER, normalizeTrainer, speedAfterLaps } from '../domain/trainer';
import {
  type BarRange,
  type InstrumentView,
  LoadError,
  type Section,
  type TrackMix,
  type TrainerConfig,
} from '../domain/types';
import type { EngineEvents, ScoreEngine } from '../engine/types';
import { type Preferences, readPreferences, writePreferences } from '../storage/preferences';
import { readSongSettings, writeSongSettings } from '../storage/songSettings';
import { useLibraryStore } from '../store/library';
import { usePracticeStore } from '../store/practice';
import { applyTheme } from '../ui/applyTheme';
import { onPhone } from '../ui/phone';
import { saveFile } from '../ui/saveFile';
import { uiScale } from '../ui/uiScale';

type PositionListener = (position: EngineEvents['position']) => void;
type InstrumentListener = (view: InstrumentView) => void;

/** Une el motor con el store. Es el único lugar que decide qué pasa con cada acción. */
export function createSession() {
  const store = usePracticeStore();
  const library = useLibraryStore();
  const positionListeners = new Set<PositionListener>();
  const instrumentListeners = new Set<InstrumentListener>();
  let lastInstrumentView: InstrumentView | null = null;
  let engine: ScoreEngine | null = null;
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
    engine.on('barsSelected', ({ start, end }) => setLoop(start, end));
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
  }

  function unmount(): void {
    engine?.destroy();
    engine = null;
    // Sin motor no hay canción abierta: también pasa al recargar módulos en desarrollo.
    store.$reset();
    engineReady = new Promise((resolve) => {
      resolveEngine = resolve;
    });
  }

  /** Con `fileName` se guarda en la biblioteca. */
  async function open(source: Blob, fileName?: string): Promise<void> {
    exporting?.abort();
    store.loading = true;
    store.error = null;
    try {
      const bytes = new Uint8Array(await source.arrayBuffer());
      const id = songId(bytes);
      const saved = readSongSettings(id);
      const target = await engineReady;
      const wanted = [...new Set([saved.track ?? 0, ...(saved.shown ?? [])])].sort((a, b) => a - b);
      const { info, tracks } = await target.load(bytes, wanted);
      const track = tracks[saved.track ?? 0] ? (saved.track ?? 0) : 0;

      const loop = saved.loop
        ? normalizeRange(saved.loop.start, saved.loop.end, info.barCount)
        : null;
      const bar = Math.min(saved.bar ?? 0, info.barCount - 1);
      store.$patch({
        songId: id,
        info,
        tracks,
        mixes: tracks.map((_, i) => ({
          mute: false,
          solo: false,
          volume: saved.volumes?.[i] ?? 1,
          balance: saved.balances?.[i] ?? null,
          program: saved.programs?.[i] ?? null,
        })),
        track,
        shown: wanted.some((i) => tracks[i]) ? wanted.filter((i) => tracks[i]) : [0],
        playing: false,
        speed: saved.speed ?? 1,
        tempo: info.tempo,
        bar,
        loop,
        loopOn: Boolean(loop && saved.loopOn),
        trainer: saved.trainer ?? { ...DEFAULT_TRAINER },
        trainerOn: false,
        laps: 0,
      });
      store.mixes.forEach((mix, i) => {
        if (volumeOf(mix) !== 1 || mix.balance !== null || mix.program !== null) sendMix(i);
      });
      target.setActiveTrack(track);
      target.setSpeed(store.speed);
      target.setLoop(store.loopOn ? loop : null);
      target.seekBar(bar);
      if (fileName) {
        const title = info.title || fileName.replace(/\.[^.]+$/, '');
        void library.save({ id, title, artist: info.artist }, bytes);
      }
    } catch (error) {
      store.error =
        error instanceof LoadError
          ? error.message
          : 'No se pudo abrir el archivo. Inténtalo otra vez.';
    } finally {
      store.loading = false;
    }
  }

  async function openSaved(id: string): Promise<void> {
    const bytes = await library.read(id);
    if (bytes) await open(new Blob([bytes]), library.songs.find((song) => song.id === id)?.title);
    else store.error = 'Esa canción ya no está guardada. Ábrela otra vez desde su archivo.';
  }

  /** `speed`: la que se eligió en el inicio. */
  async function openExercise(speed = 1): Promise<void> {
    try {
      const response = await fetch(`${import.meta.env.BASE_URL}ejercicio.alphatex`);
      if (!response.ok) throw new Error(String(response.status));
      await open(await response.blob());
      if (speed !== 1 && !store.error) setSpeed(speed);
    } catch {
      store.error = 'No se pudo cargar el ejercicio. Revisa tu conexión.';
    }
  }

  function togglePlay(): void {
    if (!engine || !store.ready) return;
    if (store.playing) engine.pause();
    else {
      setFollowing(true);
      engine.play();
    }
  }

  function toStart(): void {
    setFollowing(true);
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
    engine?.step(byBar || store.playing ? 'bar' : 'beat', direction);
  }

  /** Va a la sección y la deja elegida como tramo: con el bucle activo, pasa a repetirla. */
  function goToSection(section: Section, tick?: number): void {
    if (!engine || !store.ready) return;
    setFollowing(true);
    store.loop = { start: section.start, end: section.end };
    if (store.loopOn) engine.setLoop(store.loop);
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
    engine?.seekBar(store.loopOn && store.loop ? store.loop.end : store.info.barCount - 1);
  }

  function goToBar(barIndex: number, tick?: number): void {
    if (!engine || !store.ready || !store.info) return;
    if (!Number.isInteger(barIndex) || barIndex < 0 || barIndex >= store.info.barCount) return;
    setFollowing(true);
    if (store.loopOn && store.loop && !rangeContains(store.loop, barIndex)) setLoopOn(false);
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
    if (!store.shown.includes(index)) showTracks([index]);
  }

  function setActiveTrack(index: number): void {
    store.track = index;
    engine?.setActiveTrack(index);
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

  const volumeOf = (mix: TrackMix) => mix.volume * store.songVolume;
  function sendMix(index: number): void {
    const mix = store.mixes[index];
    if (mix) engine?.setTrackMix(index, { ...mix, volume: volumeOf(mix) });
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

  function setPreferences(change: Partial<Preferences>): void {
    const before = store.notation;
    store.$patch(change);
    if (change.theme) applyTheme(change.theme);
    if (!engine) {
      writePreferences(store);
      return;
    }
    if (change.theme) engine.setTheme(themeOf(change.theme));
    if (change.notation && (change.notation !== before || !store.info))
      engine.setNotation(store.notation);
    if (change.zoom !== undefined) engine.setZoom(store.zoom * uiScale());
    if (change.singleLine !== undefined) engine.setSingleLine(store.singleLine);
    if (change.songVolume !== undefined) for (const i of store.mixes.keys()) sendMix(i);
    if (change.masterVolume !== undefined) engine.setMasterVolume(store.masterVolume);
    engine.setMetronome(store.metronome ? store.clickVolume : 0);
    engine.setCountIn(store.countIn ? store.clickVolume : 0);
    writePreferences(store);
  }

  let exporting: AbortController | null = null;
  async function saveAudio(): Promise<void> {
    if (!engine || !store.info || exporting) return;
    exporting = new AbortController();
    const { signal } = exporting;
    const { title } = store.info;
    store.exporting = 0;
    try {
      const mixes = store.mixes.map((mix) => ({ ...mix }));
      const loop = store.loopOn && store.loop ? { ...store.loop } : null;
      const onProgress = (fraction: number) => {
        if (!signal.aborted) store.exporting = fraction;
      };
      const wav = await engine.renderWav(mixes, loop, onProgress, signal);
      const part = loop ? ` (${loop.start + 1}-${loop.end + 1})` : '';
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
      store.mixes.map((mix) => [mix.volume, mix.balance, mix.program]),
    ],
    () => {
      if (!store.songId) return;
      const { speed, track, shown, bar, loop, loopOn, trainer } = store;
      const volumes = store.mixes.map((mix) => mix.volume);
      const balances = store.mixes.map((mix) => mix.balance);
      const programs = store.mixes.map((mix) => mix.program);
      writeSongSettings(store.songId, {
        speed,
        track,
        shown,
        bar,
        loop,
        loopOn,
        trainer,
        volumes,
        balances,
        programs,
      });
    },
  );

  return {
    store,
    mount,
    unmount,
    dispose: () => {
      stopSaving();
      unmount();
    },
    openFile: (file: File) => open(file, file.name),
    openSaved,
    openExercise,
    dismissError: () => {
      store.error = null;
    },
    togglePlay,
    playFromStart,
    stopPlayback,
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
    seekNear,
    goToSection,
    stepSection,
    toEnd,
    stepTrack: (direction: 1 | -1) => selectTrack(store.track + direction),
    playedBars: () => engine?.playedBars() ?? [],
    print: () => engine?.print(),
    saveMidi: () => engine?.saveMidi(),
    saveAudio,
    cancelExport: () => exporting?.abort(),
    ticksOf: (range: BarRange) => engine?.ticksOf(range) ?? null,
    toggleMix: (index: number, key: 'mute' | 'solo') =>
      setMix(index, { [key]: !store.mixes[index]?.[key] }),
    setTrackVolume: (index: number, volume: number) => setMix(index, { volume }),
    setTrackBalance: (index: number, balance: number | null) => setMix(index, { balance }),
    setTrackProgram: (index: number, program: number | null) => setMix(index, { program }),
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
export const sessionKey: InjectionKey<Session> = Symbol('session');

export function useSession(): Session {
  const session = inject(sessionKey);
  if (!session) throw new Error('Session is not provided');
  return session;
}
