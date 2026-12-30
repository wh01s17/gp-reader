import * as alphaTab from '@coderline/alphatab';
import { nextStart } from '../domain/steps';
import { type BarRange, LoadError, type TrackMix } from '../domain/types';
import { toLoadError } from './loadError';
import { describeScore, describeTracks, showPracticeNotation } from './scoreView';
import { SHEET_COLORS } from './theme';
import type { EngineEvents, ScoreEngine } from './types';

type Beat = alphaTab.model.Beat;
type Listeners = { [E in keyof EngineEvents]: Set<(payload: EngineEvents[E]) => void> };

const barOf = (beat: Beat) => beat.voice.bar.index;

function createSettings(scrollParent: HTMLElement): alphaTab.Settings {
  const settings = new alphaTab.Settings();
  const base = import.meta.env.BASE_URL;
  settings.core.fontDirectory = `${base}font/`;
  settings.player.playerMode = alphaTab.PlayerMode.EnabledSynthesizer;
  settings.player.soundFont = `${base}soundfont/default.sf3`;
  settings.player.scrollElement = scrollParent;
  settings.player.scrollMode = alphaTab.ScrollMode.OffScreen;
  settings.player.scrollOffsetY = -24;
  // El clic y el arrastre los maneja este motor para que el bucle sea por compases completos.
  settings.player.enableSeekToClick = false;
  settings.player.enablePlaybackRangeSelection = false;

  for (const [name, hex] of Object.entries(SHEET_COLORS)) {
    const color = alphaTab.model.Color.fromJson(hex);
    if (color) settings.display.resources[name as keyof typeof SHEET_COLORS] = color;
  }
  // Título y artista ya están en la cabecera de la aplicación.
  for (const element of [
    alphaTab.NotationElement.ScoreTitle,
    alphaTab.NotationElement.ScoreSubTitle,
    alphaTab.NotationElement.ScoreArtist,
    alphaTab.NotationElement.ScoreAlbum,
    alphaTab.NotationElement.ScoreWords,
    alphaTab.NotationElement.ScoreMusic,
    alphaTab.NotationElement.ScoreWordsAndMusic,
    alphaTab.NotationElement.TrackNames,
  ]) {
    settings.notation.elements.set(element, false);
  }
  return settings;
}

function parse(data: Uint8Array, settings: alphaTab.Settings): alphaTab.model.Score {
  try {
    const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(data, settings);
    if (!score.tracks.length || !score.masterBars.length) throw new Error('Empty score');
    return score;
  } catch (cause) {
    throw toLoadError(data, cause);
  }
}

const QUARTER_TICKS = 960;

export class AlphaTabEngine implements ScoreEngine {
  readonly #api: alphaTab.AlphaTabApi;
  readonly #listeners: Listeners = {
    position: new Set(),
    state: new Set(),
    ready: new Set(),
    beatClicked: new Set(),
    barsSelected: new Set(),
    loopCompleted: new Set(),
    error: new Set(),
  };

  // Lo pedido antes de que el sintetizador esté listo se guarda y se aplica en #applyPlayback.
  #speed = 1;
  #loop: BarRange | null = null;
  #pendingTick: number | null = null;
  #pendingBar: number | null = null;
  #midiReady = false;
  /** Destino de la última búsqueda: el sintetizador tarda en confirmarla. */
  #seekTarget: number | null = null;
  #drag: { from: Beat; to: Beat } | null = null;

  constructor(host: HTMLElement, scrollParent: HTMLElement) {
    const api = new alphaTab.AlphaTabApi(host, createSettings(scrollParent));
    this.#api = api;

    api.midiLoaded.on(() => {
      this.#midiReady = true;
      this.#applyPlayback();
      this.#emit('ready', true);
    });
    api.playerStateChanged.on((e) => {
      const playing = e.state === alphaTab.synth.PlayerState.Playing;
      this.#emit('state', playing ? 'playing' : e.stopped ? 'stopped' : 'paused');
    });
    api.playerPositionChanged.on((e) => {
      if (!e.isSeek || Math.abs(e.currentTick - (this.#seekTarget ?? 0)) <= 1)
        this.#seekTarget = null;
      this.#emit('position', {
        tick: e.currentTick,
        timeMs: e.currentTime,
        endMs: e.endTime,
        barIndex: this.#barAt(e.currentTick),
        tempo: e.originalTempo,
      });
      if (e.isSeek) this.#revealTick(e.currentTick);
    });
    api.playerFinished.on(() => {
      if (this.#loop) this.#emit('loopCompleted', undefined);
    });
    api.soundFontLoadFailed.on((cause) =>
      this.#emit(
        'error',
        new LoadError('soundfont', 'No se pudieron cargar los sonidos. Recarga la página.', {
          cause,
        }),
      ),
    );
    api.error.on((cause) =>
      this.#emit(
        'error',
        new LoadError('unknown', 'Algo falló al mostrar la tablatura.', { cause }),
      ),
    );
    this.#listenToPointer();
  }

  destroy(): void {
    for (const set of Object.values(this.#listeners)) set.clear();
    this.#api.destroy();
  }

  async load(data: Uint8Array, trackIndex: number) {
    const score = parse(data, this.#api.settings);
    showPracticeNotation(score);

    if (this.#api.score) this.#api.stop();
    this.#midiReady = false;
    this.#emit('ready', false);
    this.#loop = null;
    this.#pendingBar = null;
    this.#pendingTick = null;
    this.#seekTarget = null;

    const track = score.tracks[trackIndex] ? trackIndex : 0;
    this.#api.renderScore(score, [track]);
    return { info: describeScore(score), tracks: describeTracks(score) };
  }

  showTrack(index: number): void {
    const track = this.#api.score?.tracks[index];
    if (track) this.#api.renderTracks([track]);
  }

  play(): void {
    this.#api.play();
  }

  pause(): void {
    this.#api.pause();
  }

  seekTick(tick: number): void {
    this.#pendingBar = null;
    if (!this.#midiReady) {
      this.#pendingTick = tick;
      return;
    }
    this.#seekTarget = tick;
    this.#api.tickPosition = tick;
  }

  seekBar(barIndex: number): void {
    this.#pendingTick = null;
    const tick = this.#midiReady ? this.#barSpan(barIndex)?.start : undefined;
    if (tick === undefined) this.#pendingBar = barIndex;
    else this.seekTick(tick);
  }

  /** alphaTab solo desplaza la hoja al reproducir. No hace nada si el compás ya se ve. */
  #revealTick(tick: number): void {
    if (this.#api.playerState === alphaTab.synth.PlayerState.Playing) return;
    const beat = this.#api.tickCache?.findBeat(this.#visibleTracks(), tick)?.beat;
    if (beat) this.#api.scrollToBeat(beat);
  }

  step(unit: 'beat' | 'bar', direction: 1 | -1): void {
    if (!this.#midiReady) return;
    const range = this.#api.isLooping ? this.#api.playbackRange : null;
    const starts = (unit === 'bar' ? this.#barStarts() : this.#beatStarts()).filter(
      (start) => !range || (start >= range.startTick && start < range.endTick),
    );
    // Sonando, el compás actual ya avanzó al pulsar la tecla: una negra de margen permite seguir atrás.
    const playing = this.#api.playerState === alphaTab.synth.PlayerState.Playing;
    const grace = unit === 'bar' && playing ? QUARTER_TICKS : 0;
    const from = this.#seekTarget ?? this.#api.tickPosition;
    const tick = nextStart(starts, from, direction, grace);
    if (tick !== undefined) this.seekTick(tick);
  }

  setSpeed(multiplier: number): void {
    this.#speed = multiplier;
    this.#api.playbackSpeed = multiplier;
  }

  setLoop(range: BarRange | null): void {
    this.#loop = range;
    if (this.#midiReady) this.#applyLoop();
  }

  setTrackMix(index: number, mix: TrackMix): void {
    const track = this.#api.score?.tracks[index];
    if (!track) return;
    this.#api.changeTrackMute([track], mix.mute);
    this.#api.changeTrackSolo([track], mix.solo);
  }

  on<E extends keyof EngineEvents>(event: E, fn: (payload: EngineEvents[E]) => void): () => void {
    const set = this.#listeners[event];
    set.add(fn);
    return () => set.delete(fn);
  }

  #emit<E extends keyof EngineEvents>(event: E, payload: EngineEvents[E]): void {
    for (const fn of this.#listeners[event]) fn(payload);
  }

  #applyPlayback(): void {
    this.#api.playbackSpeed = this.#speed;
    this.#applyLoop();
    if (this.#pendingBar !== null) this.seekBar(this.#pendingBar);
    else if (this.#pendingTick !== null) this.seekTick(this.#pendingTick);
    this.#pendingBar = null;
    this.#pendingTick = null;
  }

  #applyLoop(): void {
    const first = this.#loop && this.#barSpan(this.#loop.start);
    const last = this.#loop && this.#barSpan(this.#loop.end);
    this.#api.isLooping = Boolean(first && last);
    if (!first || !last) {
      this.#api.playbackRange = null;
      return;
    }
    const range = new alphaTab.synth.PlaybackRange();
    range.startTick = first.start;
    range.endTick = last.end;
    this.#api.playbackRange = range;
  }

  #visibleTracks(): Set<number> {
    return new Set(this.#api.tracks.map((track) => track.index));
  }

  #barStarts(): number[] {
    return this.#api.tickCache?.masterBars.map((bar) => bar.start) ?? [];
  }

  /** Inicios de las notas y silencios de la pista visible, en el orden en que suenan. */
  #beatStarts(): number[] {
    const visible = this.#visibleTracks();
    const starts: number[] = [];
    for (const bar of this.#api.tickCache?.masterBars ?? []) {
      for (let slice = bar.firstBeat; slice; slice = slice.nextBeat)
        if (slice.getVisibleBeatAtStart(visible)) starts.push(bar.start + slice.start);
    }
    return starts;
  }

  /** Primera vez que suena el compás, contando repeticiones. */
  #barSpan(barIndex: number): { start: number; end: number } | null {
    const bar = this.#api.tickCache?.masterBars.find((b) => b.masterBar.index === barIndex);
    return bar ? { start: bar.start, end: bar.end } : null;
  }

  #barAt(tick: number): number {
    const bars = this.#api.tickCache?.masterBars ?? [];
    let low = 0;
    let high = bars.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if ((bars[mid]?.start ?? 0) <= tick) low = mid;
      else high = mid - 1;
    }
    return bars[low]?.masterBar.index ?? 0;
  }

  #listenToPointer(): void {
    this.#api.beatMouseDown.on((beat) => {
      this.#drag = { from: beat, to: beat };
    });
    this.#api.beatMouseMove.on((beat) => {
      if (!this.#drag || this.#drag.to === beat) return;
      this.#drag.to = beat;
      this.#api.highlightPlaybackRange(this.#drag.from, beat);
    });
    this.#api.beatMouseUp.on(() => {
      const drag = this.#drag;
      this.#drag = null;
      if (!drag) return;
      this.#api.clearPlaybackRangeHighlight();
      const from = barOf(drag.from);
      if (drag.from === drag.to) {
        const tick = this.#api.tickCache?.getBeatStart(drag.from) ?? 0;
        this.#emit('beatClicked', { barIndex: from, tick });
      } else {
        const to = barOf(drag.to);
        this.#emit('barsSelected', { start: Math.min(from, to), end: Math.max(from, to) });
      }
    });
  }
}
