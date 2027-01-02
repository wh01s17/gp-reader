import * as alphaTab from '@coderline/alphatab';
import type { EditCursor, PickedPlace, Span } from '../domain/editing';
import type { Accents, Subdivision } from '../domain/metronome';
import type { Recording, SyncPoint } from '../domain/recording';
import type { HeardNotes } from '../domain/scaleFinder';
import { SHEET_STYLE_KEYS, type SheetStyle } from '../domain/sheetStyle';
import { nextStart } from '../domain/steps';
import type { Theme } from '../domain/themes';
import {
  type BarRange,
  LoadError,
  type LoopRange,
  type PlayedBar,
  type TrackMix,
} from '../domain/types';
import type { Notation } from '../domain/view';
import { placeClicks } from './clicks';
import type { EditableEngine, EditContext } from './editable';
import { EditCursorLayer } from './editCursor';
import { excerpt } from './excerpt';
import { downloadMidi, printScore, renderWav } from './export';
import { wrongBars } from './fill';
import { TrackTimeline } from './frames';
import { heardNotes } from './heard';
import { toLoadError } from './loadError';
import { beatLoop, loopTicks } from './loop';
import { fromMidi, isMidi } from './midiImport';
import { dressed } from './orchestraSheet';
import { dropMadeUpStrings } from './pitched';
import { Playhead } from './playhead';
import { attachRecording, ownRecording, syncPointsOf, withoutRecording } from './recording';
import { countLossyCurves, toGp } from './saveGp';
import {
  applyNotation,
  describeScore,
  describeTracks,
  joinLinkedStaves,
  separateDrums,
} from './scoreView';
import { musicFamily, prepareStyle } from './sheetStyle';
import { notePrints, restoreSigns, withSigns, writeOut } from './simile';
import { LOUDNESS_WITH_RECORDING, Speaker } from './speaker';
import { colorSheet } from './theme';
import { retune } from './tuning';
import type { EngineEvents, GpFile, KeptScore, ScoreEngine, SheetView } from './types';

type Beat = alphaTab.model.Beat;
type Listeners = { [E in keyof EngineEvents]: Set<(payload: EngineEvents[E]) => void> };

const INCLUDED_BANK = `${import.meta.env.BASE_URL}soundfont/default.sf3`;

const barOf = (beat: Beat) => beat.voice.bar.index;

function createSettings(scrollParent: HTMLElement): alphaTab.Settings {
  const settings = new alphaTab.Settings();
  const base = import.meta.env.BASE_URL;
  settings.core.fontDirectory = `${base}font/`;
  settings.player.playerMode = alphaTab.PlayerMode.EnabledSynthesizer;
  settings.player.soundFont = INCLUDED_BANK;
  settings.player.scrollElement = scrollParent;
  settings.player.scrollMode = alphaTab.ScrollMode.OffScreen;
  settings.player.scrollOffsetY = -24;
  // El clic y el arrastre los maneja este motor para distinguir práctica y edición.
  settings.player.enableSeekToClick = false;
  settings.player.enablePlaybackRangeSelection = false;

  // La cabecera y la lista de pistas ya muestran estos datos.
  for (const element of [
    alphaTab.NotationElement.ScoreTitle,
    alphaTab.NotationElement.ScoreSubTitle,
    alphaTab.NotationElement.ScoreArtist,
    alphaTab.NotationElement.ScoreAlbum,
    alphaTab.NotationElement.ScoreWords,
    alphaTab.NotationElement.ScoreMusic,
    alphaTab.NotationElement.ScoreWordsAndMusic,
    alphaTab.NotationElement.GuitarTuning,
  ]) {
    settings.notation.elements.set(element, false);
  }
  return settings;
}

function parse(data: Uint8Array, settings: alphaTab.Settings): alphaTab.model.Score {
  try {
    const score = isMidi(data)
      ? fromMidi(data, settings)
      : alphaTab.importer.ScoreLoader.loadScoreFromBytes(data, settings);
    if (!score.tracks.length || !score.masterBars.length) throw new Error('Empty score');
    const joined = joinLinkedStaves(score);
    if (dropMadeUpStrings(score) || joined) score.finish(settings);
    return score;
  } catch (cause) {
    throw toLoadError(data, cause);
  }
}

const keptScores = new WeakMap<KeptScore, alphaTab.model.Score>();

const QUARTER_TICKS = 960;
/** Lo que se espera tras una edición para rehacer el audio: al escribir seguido, una sola vez. */
const MIDI_DELAY = 300;
const DRAW_LIMIT = 3000;
/** A volumen 1 el clic de alphaTab llega a la mitad de la música y no se oye al practicar. */
const COUNT_IN_GAIN = 3;
/** Menor, porque sus acentos superponen dos clics: así el primer pulso suena igual en ambos. */
const METRONOME_GAIN = 2.25;

export class AlphaTabEngine implements ScoreEngine, EditableEngine {
  readonly #api: alphaTab.AlphaTabApi;
  readonly #host: HTMLElement;
  readonly #listeners: Listeners = {
    position: new Set(),
    state: new Set(),
    ready: new Set(),
    instrumentView: new Set(),
    beatClicked: new Set(),
    barsSelected: new Set(),
    loopCompleted: new Set(),
    editPicked: new Set(),
    editDragged: new Set(),
    wrongBars: new Set(),
    edited: new Set(),
    error: new Set(),
  };

  // Lo pedido antes de que el sintetizador esté listo se guarda y se aplica en #applyPlayback.
  #speed = 1;
  #loop: LoopRange | null = null;
  #pendingTick: number | null = null;
  #pendingBar: number | null = null;
  #midiReady = false;
  /** Sonaba al cambiar la afinación o los clics: hay que seguir en cuanto esté el MIDI nuevo. */
  #resume = false;
  /** Se pidió reproducir mientras se rehacía el audio. */
  #playWhenReady = false;
  /** Destino de la última búsqueda: el sintetizador tarda en confirmarla. */
  #seekTarget: number | null = null;
  #notation: Notation = 'tab';
  #orchestra = false;
  #theme: Theme | null = null;
  #clicks: [Subdivision, Accents] = [1, {}];
  #style: SheetStyle | null = null;
  /** Se cumple con el último estilo puesto: la hoja no se dibuja antes con otro. */
  #styled: Promise<void> = Promise.resolve();
  #activeTrack = 0;
  /** Se cumple cuando ya suena el banco incluido. */
  readonly #included: Promise<void>;
  /** El propio, sobre el incluido. */
  #ownBank: Uint8Array | null = null;
  #addingBank = false;
  /** Volviendo a poner el propio en un reproductor nuevo: hasta entonces, tocar se cortaría. */
  #restoringBank: object | null = null;
  /** Se arma al pedirla y se descarta al cambiar de canción o de pista. */
  #timeline: TrackTimeline | null = null;
  /** Las que tienen algo cambiado en la mezcla. */
  readonly #mixed = new Set<alphaTab.model.Track>();
  #frame = -1;
  readonly #playhead = new Playhead();
  #animation = 0;
  /** Tras redibujar por zoom, notación o canción nueva, el cursor debe quedar a la vista. */
  #revealAfterRender = false;
  #drag: { from: Beat; to: Beat } | null = null;
  readonly #editCursor: EditCursorLayer;
  readonly #speaker: Speaker;
  #checksBars = false;
  #repeatSigns = true;
  /** alphaTab está dibujando la hoja en otro hilo. */
  #drawing: ReturnType<typeof setTimeout> | null = null;
  #afterDrawing: (() => void)[] = [];
  /** Hay ediciones que el audio todavía no tiene. */
  #staleMidi: ReturnType<typeof setTimeout> | null = null;

  /** `compact` quita casi todo el margen de la hoja: en un teléfono hace falta el espacio. */
  constructor(host: HTMLElement, scrollParent: HTMLElement, compact = false) {
    const settings = createSettings(scrollParent);
    if (compact) settings.display.padding = [8, 8];
    const api = new alphaTab.AlphaTabApi(host, settings);
    this.#api = api;
    this.#host = host;
    // Todo dibujo pasa por aquí, también los que alphaTab pide solo.
    const { renderer } = api;
    const render = renderer.renderScore.bind(renderer);
    renderer.renderScore = (score, ...rest) =>
      score
        ? dressed(score, this.#orchestra, settings.display.resources.mainGlyphColor, () =>
            render(score, ...rest),
          )
        : render(score, ...rest);
    this.#editCursor = new EditCursorLayer(api, host);
    this.#speaker = new Speaker(api);

    api.midiLoad.on((midi) => placeClicks(midi, ...this.#clicks));
    api.midiLoaded.on(() => {
      this.#midiReady = true;
      this.#timeline = null;
      this.#applyPlayback();
      this.#start();
    });
    api.playerReady.on(() => {
      this.#speaker.attach();
      this.#announceReady();
    });
    api.playerStateChanged.on((e) => {
      const playing = e.state === alphaTab.synth.PlayerState.Playing;
      this.#emit('state', playing ? 'playing' : e.stopped ? 'stopped' : 'paused');
      cancelAnimationFrame(this.#animation);
      this.#speaker.release();
      if (playing) this.#animate();
      else {
        this.#showFrame(this.#activeTimeline().indexAt(api.tickPosition));
        // Editando, escuchar un pasaje no pierde el lugar donde se escribe.
        this.#followEditCursor();
      }
    });
    api.playerPositionChanged.on((e) => {
      if (!e.isSeek || Math.abs(e.currentTick - (this.#seekTarget ?? 0)) <= 1)
        this.#seekTarget = null;
      const { barIndex, start } = this.barAt(e.currentTick);
      this.#emit('position', {
        tick: e.currentTick,
        endTick: e.endTick,
        timeMs: e.currentTime,
        endMs: e.endTime,
        barIndex,
        barStart: start,
        // El de la grabación no es el escrito.
        tempo: this.#api.useSyncPoints
          ? Math.round(e.modifiedTempo / this.#speed)
          : e.originalTempo,
      });
      if (!e.isSeek) {
        const ticksPerMs = (e.modifiedTempo * QUARTER_TICKS) / 60_000;
        this.#playhead.report(e.currentTick, ticksPerMs, performance.now());
        return;
      }
      this.#playhead.reset(e.currentTick);
      this.#revealTick(e.currentTick);
      this.#showFrame(this.#activeTimeline().indexAt(e.currentTick));
    });
    // Cambió el ancho: los compases se reparten de otra forma y el cursor puede quedar fuera de la vista.
    api.resize.on(() => {
      this.#revealAfterRender = true;
    });
    api.postRenderFinished.on(() => {
      this.#checkBars();
      this.#drawn();
      if (!this.#revealAfterRender) return;
      this.#revealAfterRender = false;
      this.#revealTick(this.#api.tickPosition);
    });
    api.playerFinished.on(() => {
      if (this.#loop) this.#emit('loopCompleted', undefined);
    });
    api.soundFontLoadFailed.on((cause) => {
      // De un banco propio avisa quien lo pidió.
      if (this.#addingBank) return;
      this.#emit(
        'error',
        new LoadError('soundfont', 'No se pudieron cargar los sonidos. Recarga la página.', {
          cause,
        }),
      );
    });
    this.#included = new Promise((resolve) => {
      const off = api.soundFontLoaded.on(() => {
        off();
        resolve();
      });
    });
    api.error.on((cause) =>
      this.#emit(
        'error',
        new LoadError('unknown', 'Algo falló al mostrar la tablatura.', { cause }),
      ),
    );
    this.#listenToPointer();
  }

  destroy(): void {
    this.#dropStaleMidi();
    this.#afterDrawing = [];
    this.#drawn();
    cancelAnimationFrame(this.#animation);
    for (const set of Object.values(this.#listeners)) set.clear();
    this.#style = null;
    this.#speaker.destroy();
    this.#api.destroy();
  }

  async load(
    data: Uint8Array | KeptScore,
    trackIndexes: number[],
    range: BarRange | null = null,
    tunings: (number[] | null)[] = [],
  ) {
    await this.#styled;
    const kept = data instanceof Uint8Array ? null : keptScores.get(data);
    const whole = kept ?? parse(data as Uint8Array, this.#api.settings);
    const score = range ? excerpt(whole, range, this.#api.settings) : whole;
    if (!this.#repeatSigns) writeOut(score, this.#api.settings);
    applyNotation(score, this.#notation);
    separateDrums(score);
    const retuned = score.tracks.filter((track, i) => retune(track, tunings[i] ?? null));
    if (retuned.length) score.finish(this.#api.settings);

    if (this.#api.score) this.#api.stop();
    this.#dropStaleMidi();
    this.#afterDrawing = [];
    this.#midiReady = false;
    this.#emit('ready', false);
    this.#loop = null;
    this.#pendingBar = null;
    this.#pendingTick = null;
    this.#resume = false;
    this.#playWhenReady = false;
    this.#seekTarget = null;
    this.#timeline = null;
    this.#mixed.clear();

    const shown = trackIndexes.filter((index) => score.tracks[index]);
    this.#revealAfterRender = true;
    // Una grabación es de su canción: si esta tiene, llega después.
    this.#usePlayer(false);
    this.#api.renderScore(score, shown.length ? shown : [0]);
    return { info: describeScore(score), tracks: describeTracks(score) };
  }

  keep(): KeptScore | null {
    const { score } = this.#api;
    if (!score) return null;
    const handle: KeptScore = { kept: true };
    keptScores.set(handle, score);
    return handle;
  }

  saveGp(draft = false): GpFile | null {
    const { score, settings } = this.#api;
    if (!score) return null;
    return withSigns(score, () => ({
      bytes: withoutRecording(score, draft, () => toGp(score, settings)),
      lossyCurves: countLossyCurves(score),
    }));
  }

  ownRecording(): Recording | null {
    const { score } = this.#api;
    return score && ownRecording(score);
  }

  syncPoints(): SyncPoint[] {
    const { score } = this.#api;
    return score ? syncPointsOf(score) : [];
  }

  setRecording(recording: Recording | null): void {
    const { score } = this.#api;
    if (!score) return;
    attachRecording(score, recording);
    this.#rememberPlace();
    this.#usePlayer(Boolean(recording));
    this.#api.loadMidiForScore();
  }

  setRecordingVolume(volume: number): void {
    this.#api.mediaVolume = volume;
  }

  /** Con grabación, alphaTab usa otro reproductor, que parte sin banco propio. */
  #usePlayer(withRecording: boolean): void {
    const { EnabledSynthesizer, EnabledBackingTrackWithSynthesizer } = alphaTab.PlayerMode;
    const mode = withRecording ? EnabledBackingTrackWithSynthesizer : EnabledSynthesizer;
    const { player } = this.#api.settings;
    // Sin su audio, el sintetizador también seguiría las marcas.
    this.#api.useSyncPoints = withRecording;
    this.#api.synthesizerVolume = withRecording ? LOUDNESS_WITH_RECORDING : 1;
    if (player.playerMode === mode) return;
    player.playerMode = mode;
    this.#api.updateSettings();
    this.#emit('ready', false);
    const bank = this.#ownBank;
    const turn = bank && {};
    this.#restoringBank = turn;
    if (!bank) return;
    const off = this.#api.soundFontLoaded.on(async () => {
      off();
      if (this.#restoringBank !== turn) return;
      await this.#loadBank(bank, true).catch(() => {});
      if (this.#restoringBank !== turn) return;
      this.#restoringBank = null;
      this.#start();
    });
  }

  /** Con todo cargado, sigue lo que se dejó a medias. */
  #start(): void {
    if (!this.#midiReady || this.#restoringBank) return;
    this.#announceReady();
    if (this.#resume) this.#continue();
    else this.#followEditCursor();
    if (this.#playWhenReady) this.#speaker.play();
    this.#playWhenReady = false;
  }

  editContext(): EditContext | null {
    const { score, settings } = this.#api;
    if (score) notePrints(score);
    return score && { score, settings };
  }

  /**
   * Las medidas de un dibujo llegan después y se leen sobre la canción tal como esté entonces: si ya le falta
   * un tiempo, alphaTab falla. Por eso no se edita hasta que termine, que son unas decenas de milisegundos.
   */
  whenDrawn(work: () => void): void {
    if (this.#drawing === null && !this.#afterDrawing.length) work();
    else this.#afterDrawing.push(work);
  }

  #draw(hints?: alphaTab.rendering.RenderHints): void {
    this.#startDrawing();
    this.#api.render(hints);
  }

  #startDrawing(): void {
    if (this.#drawing !== null) clearTimeout(this.#drawing);
    // Con la hoja oculta el dibujo puede no terminar nunca.
    this.#drawing = setTimeout(() => this.#drawn(), DRAW_LIMIT);
  }

  #drawn(): void {
    if (this.#drawing !== null) clearTimeout(this.#drawing);
    this.#drawing = null;
    // Una acción que vuelve a dibujar deja esperando a las que siguen.
    while (this.#drawing === null && this.#afterDrawing.length) this.#afterDrawing.shift()?.();
  }

  refresh(firstBar: number | null, tracksToo = false): void {
    const { score } = this.#api;
    if (score && tracksToo) {
      applyNotation(score, this.#notation);
      this.#emit('edited', { info: describeScore(score), tracks: describeTracks(score) });
    }
    this.#draw({
      reuseViewport: true,
      ...(firstBar !== null && { firstChangedMasterBar: firstBar }),
    });
    this.#reloadMidiSoon();
  }

  arrange(shown: number[]): void {
    const { score } = this.#api;
    if (!score) return;
    // El sintetizador recuerda por canal: un solo en una pista quitada callaría a las demás.
    const gone = [...this.#mixed].filter((track) => !score.tracks.includes(track));
    for (const track of gone) this.#mixed.delete(track);
    if (gone.length) {
      this.#api.changeTrackMute(gone, false);
      this.#api.changeTrackSolo(gone, false);
    }
    separateDrums(score);
    applyNotation(score, this.#notation);
    this.#emit('edited', { info: describeScore(score), tracks: describeTracks(score) });
    this.#startDrawing();
    this.showTracks(shown);
    this.#reloadMidiSoon();
  }

  /** En un tema largo toma cientos de milisegundos: primero se ve el cambio, y varios seguidos cuentan por uno. */
  #reloadMidiSoon(): void {
    this.#dropStaleMidi();
    this.#staleMidi = setTimeout(() => this.#updateMidi(), MIDI_DELAY);
  }

  #dropStaleMidi(): void {
    if (this.#staleMidi !== null) clearTimeout(this.#staleMidi);
    this.#staleMidi = null;
  }

  #updateMidi(): void {
    this.#dropStaleMidi();
    const { score } = this.#api;
    if (!score) return;
    this.#reloadMidi();
    this.#emit('edited', { info: describeScore(score), tracks: describeTracks(score) });
  }

  setBarChecks(on: boolean): void {
    this.#checksBars = on;
    this.#checkBars();
  }

  #checkBars(): void {
    const staves = this.#checksBars ? this.#api.tracks.flatMap((track) => track.staves) : [];
    const wrong = staves.flatMap(wrongBars);
    this.#editCursor.markWrong(wrong);
    this.#emit('wrongBars', wrong);
  }

  showEditCursor(cursor: EditCursor | null, chosen: Span | null = null): void {
    this.#editCursor.show(cursor, chosen);
    if (this.#api.playerState === alphaTab.synth.PlayerState.Playing) return;
    this.#editCursor.reveal();
    this.#followEditCursor();
  }

  /** En pausa, reproducir parte desde el cursor, y el mástil y el teclado muestran su tiempo. */
  #followEditCursor(): void {
    const { beat } = this.#editCursor;
    if (!beat || !this.#midiReady || this.#staleMidi !== null) return;
    if (this.#api.playerState === alphaTab.synth.PlayerState.Playing) return;
    // Cero también es «no se sabe»: entonces, el inicio del compás.
    const start = this.#api.tickCache?.getBeatStart(beat) || this.#barSpan(barOf(beat))?.start;
    if (start !== undefined && start !== this.currentTick()) this.seekTick(start);
  }

  hear(beat: Beat): void {
    if (this.#api.playerState !== alphaTab.synth.PlayerState.Playing) this.#speaker.playBeat(beat);
  }

  shownTracks(): number[] {
    return this.#api.tracks.map((track) => track.index);
  }

  showTracks(indexes: number[]): void {
    const tracks = this.#api.score?.tracks.filter((track) => indexes.includes(track.index));
    if (!tracks?.length) return;
    this.#revealAfterRender = true;
    this.#api.renderTracks(tracks);
  }

  setActiveTrack(index: number): void {
    this.#activeTrack = index;
    this.#timeline = null;
    if (!this.#midiReady) return;
    this.#frame = -1;
    this.#showFrame(this.#activeTimeline().indexAt(this.#api.tickPosition));
  }

  #activeTimeline(): TrackTimeline {
    this.#timeline ??= new TrackTimeline(this.#api.tickCache?.masterBars ?? [], this.#activeTrack);
    return this.#timeline;
  }

  /** Mientras suena, el mástil y el teclado cambian en el cuadro en que toca, no al llegar el informe. */
  #animate(): void {
    this.#animation = requestAnimationFrame(() => {
      const end = this.#api.isLooping ? this.#api.playbackRange?.endTick : undefined;
      const tick = this.#playhead.tickAt(performance.now());
      this.#showFrame(this.#activeTimeline().indexAt(Math.min(tick, (end ?? Infinity) - 1)));
      this.#animate();
    });
  }

  #showFrame(index: number): void {
    if (index === this.#frame) return;
    this.#frame = index;
    this.#emit('instrumentView', this.#activeTimeline().view(index));
  }

  play(): void {
    // Con ediciones recientes, primero el audio nuevo: sigue solo en cuanto esté.
    if (this.#staleMidi !== null) this.#updateMidi();
    if (this.#midiReady && !this.#restoringBank) this.#speaker.play();
    else this.#playWhenReady = true;
  }

  pause(): void {
    this.#resume = false;
    this.#playWhenReady = false;
    this.#api.pause();
  }

  seekTick(tick: number): void {
    this.#pendingBar = null;
    if (!this.#midiReady) {
      this.#pendingTick = tick;
      return;
    }
    const span = this.#loop?.offsets && this.ticksOf(this.#loop);
    if (span && (tick < span.start || tick >= span.end)) tick = span.start;
    this.#seekTarget = tick;
    this.#api.tickPosition = tick;
  }

  seekBar(barIndex: number): void {
    this.#pendingTick = null;
    const tick = this.#midiReady ? this.#barSpan(barIndex)?.start : undefined;
    if (tick === undefined) this.#pendingBar = barIndex;
    else this.seekTick(tick);
  }

  currentTick(): number | null {
    return this.#midiReady ? (this.#seekTarget ?? this.#api.tickPosition) : null;
  }

  barFromPoint(clientX: number, clientY: number): number | null {
    const surface = this.#host.querySelector('.at-surface')?.getBoundingClientRect();
    const lookup = this.#api.boundsLookup;
    if (!surface || !lookup) return null;
    const beat = lookup.getBeatAtPos(clientX - surface.left, clientY - surface.top);
    return beat && barOf(beat);
  }

  placeFromPoint(clientX: number, clientY: number): PickedPlace | null {
    return this.#editCursor.pick(clientX, clientY);
  }

  highlight(range: BarRange | null): void {
    const bars = this.#api.tracks[0]?.staves[0]?.bars;
    const first = range && bars?.[range.start]?.voices[0]?.beats[0];
    const last = range && bars?.[range.end]?.voices[0]?.beats.at(-1);
    if (first && last) this.#api.highlightPlaybackRange(first, last);
    else this.#api.clearPlaybackRangeHighlight();
  }

  heardNotes(track: number, range: BarRange | null): HeardNotes {
    return heardNotes(this.#api.score?.tracks[track], range);
  }

  barAt(tick: number): { barIndex: number; start: number } {
    const bars = this.#api.tickCache?.masterBars ?? [];
    let low = 0;
    let high = bars.length - 1;
    while (low < high) {
      const mid = (low + high + 1) >> 1;
      if ((bars[mid]?.start ?? 0) <= tick) low = mid;
      else high = mid - 1;
    }
    return { barIndex: bars[low]?.masterBar.index ?? 0, start: bars[low]?.start ?? 0 };
  }

  playedBars(): PlayedBar[] {
    const bars = this.#midiReady ? this.#api.tickCache?.masterBars : undefined;
    return (bars ?? []).map(({ masterBar, start, end }) => ({
      barIndex: masterBar.index,
      start,
      end,
    }));
  }

  ticksOf(range: LoopRange): { start: number; end: number } | null {
    return loopTicks(range, this.#barSpan(range.start), this.#barSpan(range.end));
  }

  /** alphaTab solo desplaza la hoja al reproducir. No hace nada si el compás ya se ve. */
  #revealTick(tick: number): void {
    if (this.#api.playerState === alphaTab.synth.PlayerState.Playing) return;
    if (this.#editCursor.cursor) {
      this.#editCursor.reveal();
      return;
    }
    const beat = this.#api.tickCache?.findBeat(this.#visibleTracks(), tick)?.beat;
    if (beat) this.#api.scrollToBeat(beat);
  }

  step(unit: 'beat' | 'bar', direction: 1 | -1): void {
    if (!this.#midiReady) return;
    const range = this.#api.isLooping ? this.#api.playbackRange : null;
    const starts = (unit === 'bar' ? this.#barStarts() : this.#activeTimeline().starts).filter(
      (start) => !range || (start >= range.startTick && start < range.endTick),
    );
    // Sonando, el compás actual ya avanzó al pulsar la tecla: una negra de margen permite seguir atrás.
    const playing = this.#api.playerState === alphaTab.synth.PlayerState.Playing;
    const grace = unit === 'bar' && playing ? QUARTER_TICKS : 0;
    const from = this.#seekTarget ?? this.#api.tickPosition;
    if (range && starts[0] !== range.startTick) starts.unshift(range.startTick);
    const tick = nextStart(starts, from, direction, grace);
    if (tick !== undefined) this.seekTick(tick);
  }

  setSpeed(multiplier: number): void {
    this.#speed = multiplier;
    this.#api.playbackSpeed = multiplier;
  }

  setLoop(range: LoopRange | null): void {
    this.#loop = range;
    if (this.#midiReady) this.#applyLoop();
  }

  setTrackMix(index: number, mix: TrackMix): void {
    const track = this.#api.score?.tracks[index];
    if (!track) return;
    this.#mixed.add(track);
    this.#api.changeTrackMute([track], mix.mute);
    this.#api.changeTrackSolo([track], mix.solo);
    this.#api.changeTrackVolume([track], mix.volume);
    this.#api.changeTrackBalance([track], mix.balance === null ? null : mix.balance * 16);
    this.#api.changeTrackProgram([track], mix.program);
    this.#api.changeTrackTranspositionPitch([track], mix.transpose);
  }

  setTuning(index: number, tuning: number[] | null) {
    const { score, settings } = this.#api;
    const track = score?.tracks[index];
    if (!score || !track) return [];
    if (retune(track, tuning)) {
      score.finish(settings);
      this.#revealAfterRender = true;
      this.#draw();
      this.#reloadMidi();
    }
    return describeTracks(score);
  }

  /** Sigue desde el mismo lugar y, si sonaba, sonando. */
  #reloadMidi(): void {
    this.#rememberPlace();
    this.#api.loadMidiForScore();
  }

  #rememberPlace(): void {
    const tick = this.currentTick();
    if (tick !== null) this.#pendingTick = tick;
    this.#resume ||= this.#api.playerState === alphaTab.synth.PlayerState.Playing;
    this.#midiReady = false;
    this.#seekTarget = null;
  }

  /** Sin repetir la cuenta de entrada: la reproducción nunca se detuvo para quien toca. */
  #continue(): void {
    if (!this.#resume) return;
    this.#resume = false;
    const { countInVolume } = this.#api;
    this.#api.countInVolume = 0;
    this.#speaker.play();
    this.#api.countInVolume = countInVolume;
  }

  async setSoundBank(bytes: Uint8Array | null): Promise<void> {
    if (!bytes && !this.#ownBank) return;
    await this.#included;
    // alphaTab pausa para cargar un banco.
    const playing = this.#api.playerState === alphaTab.synth.PlayerState.Playing;
    this.#addingBank = true;
    try {
      // Primero encima de lo que hay: si el archivo no sirve, nada cambia.
      if (bytes) await this.#loadBank(bytes, true);
      if (this.#ownBank) {
        // El propio anterior solo se quita empezando de nuevo.
        await this.#loadBank(INCLUDED_BANK, false);
        this.#ownBank = null;
        if (bytes) await this.#loadBank(bytes, true);
      }
      this.#ownBank = bytes;
    } finally {
      this.#addingBank = false;
      this.#resume ||= playing;
      if (this.#midiReady) this.#continue();
    }
  }

  #loadBank(source: Uint8Array | string, append: boolean): Promise<void> {
    const { soundFontLoaded, soundFontLoadFailed } = this.#api;
    return new Promise((resolve, reject) => {
      const done = (error?: Error) => {
        offLoaded();
        offFailed();
        if (!error) resolve();
        else reject(new LoadError('soundfont', 'No se pudo cargar este banco.', { cause: error }));
      };
      const offLoaded = soundFontLoaded.on(() => done());
      const offFailed = soundFontLoadFailed.on(done);
      this.#api.loadSoundFont(source, append);
    });
  }

  setMasterVolume(volume: number): void {
    this.#api.masterVolume = volume;
  }

  setMetronome(volume: number): void {
    this.#api.metronomeVolume = volume * METRONOME_GAIN;
  }

  setCountIn(volume: number): void {
    this.#api.countInVolume = volume * COUNT_IN_GAIN;
  }

  setClicks(subdivision: Subdivision, accents: Accents): void {
    const same = JSON.stringify([subdivision, accents]) === JSON.stringify(this.#clicks);
    this.#clicks = [subdivision, accents];
    if (!same && this.#api.score) this.#reloadMidiSoon();
  }

  setNotation(notation: Notation): void {
    this.#notation = notation;
    const score = this.#api.score;
    if (!score) return;
    applyNotation(score, notation);
    this.#revealAfterRender = true;
    this.#draw();
  }

  setSheetView({ orchestra, notation, scale }: SheetView, trackIndexes: number[] | null): void {
    this.#orchestra = orchestra;
    this.#notation = notation;
    const { settings, score } = this.#api;
    if (settings.display.scale !== scale) {
      settings.display.scale = scale;
      // Sin función de cambio no redibuja: lo hace `showTracks`, una sola vez.
      this.#api.updateSettings();
    }
    if (!score || !trackIndexes) return;
    applyNotation(score, notation);
    this.showTracks(trackIndexes);
  }

  setTheme(theme: Theme): void {
    if (this.#theme === theme) return;
    this.#theme = theme;
    this.#revealAfterRender = true;
    this.#api.updateSettings((settings) => colorSheet(settings.display.resources, theme));
  }

  setSheetStyle(style: SheetStyle): void {
    if (this.#style && SHEET_STYLE_KEYS.every((key) => this.#style?.[key] === style[key])) return;
    this.#style = style;
    this.#styled = prepareStyle(style).then(
      (apply) => {
        // Mientras cargaba se eligió otro, o se cerró la hoja.
        if (this.#style !== style) return;
        this.#host.style.setProperty('--music-font', musicFamily(style.musicFont));
        this.#revealAfterRender = true;
        this.#api.updateSettings(apply);
      },
      () => {
        if (this.#style !== style) return;
        this.#style = null;
        this.#emit(
          'error',
          new LoadError('unknown', 'No se pudo cargar el estilo de la hoja. Revisa tu conexión.'),
        );
      },
    );
  }

  setZoom(scale: number): void {
    if (this.#api.settings.display.scale === scale) return;
    this.#revealAfterRender = true;
    this.#api.updateSettings((settings) => {
      settings.display.scale = scale;
    });
  }

  setRepeatSigns(on: boolean, now: boolean): void {
    if (this.#repeatSigns === on) return;
    this.#repeatSigns = on;
    const { score, settings } = this.#api;
    if (!score || !now) return;
    this.whenDrawn(() => {
      const change = this.#repeatSigns ? restoreSigns : writeOut;
      if (!change(score, settings)) return;
      this.#revealAfterRender = true;
      this.refresh(null, true);
    });
  }

  setSingleLine(on: boolean): void {
    const { LayoutMode } = alphaTab;
    const mode = on ? LayoutMode.Horizontal : LayoutMode.Page;
    if (this.#api.settings.display.layoutMode === mode) return;
    this.#revealAfterRender = true;
    this.#api.updateSettings((settings) => {
      settings.display.layoutMode = mode;
    });
  }

  setFollow(follow: boolean): void {
    const { ScrollMode } = alphaTab;
    this.#api.settings.player.scrollMode = follow ? ScrollMode.OffScreen : ScrollMode.Off;
    // Sin función de cambio no redibuja la hoja.
    this.#api.updateSettings();
    if (follow) this.#api.scrollToCursor();
  }

  print(): void {
    printScore(this.#api, this.#orchestra, this.#host.style.getPropertyValue('--music-font'));
  }

  saveMidi(): void {
    downloadMidi(this.#api);
  }

  renderWav(
    mixes: TrackMix[],
    range: LoopRange | null,
    onProgress: (fraction: number) => void,
    signal: AbortSignal,
  ): Promise<Blob> {
    return renderWav(this.#api, mixes, range && this.ticksOf(range), onProgress, signal);
  }

  on<E extends keyof EngineEvents>(event: E, fn: (payload: EngineEvents[E]) => void): () => void {
    const set = this.#listeners[event];
    set.add(fn);
    return () => set.delete(fn);
  }

  #emit<E extends keyof EngineEvents>(event: E, payload: EngineEvents[E]): void {
    for (const fn of this.#listeners[event]) fn(payload);
  }

  /** Las notas y los sonidos cargan por separado y en cualquier orden: hacen falta ambos. */
  #announceReady(): void {
    if (!this.#midiReady || this.#restoringBank || !this.#api.isReadyForPlayback) return;
    this.#emit('ready', true);
    this.#frame = -1;
    this.#showFrame(this.#activeTimeline().indexAt(this.#seekTarget ?? this.#api.tickPosition));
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
    const span = this.#loop && this.ticksOf(this.#loop);
    this.#api.isLooping = Boolean(span);
    if (!span) {
      this.#api.playbackRange = null;
      return;
    }
    const range = new alphaTab.synth.PlaybackRange();
    range.startTick = span.start;
    range.endTick = span.end;
    this.#api.playbackRange = range;
  }

  #visibleTracks(): Set<number> {
    return new Set(this.#api.tracks.map((track) => track.index));
  }

  #barStarts(): number[] {
    return this.#api.tickCache?.masterBars.map((bar) => bar.start) ?? [];
  }

  /** Primera vez que suena el compás, contando repeticiones. */
  #barSpan(barIndex: number): { start: number; end: number } | null {
    const bar = this.#api.tickCache?.masterBars.find((b) => b.masterBar.index === barIndex);
    return bar ? { start: bar.start, end: bar.end } : null;
  }

  #listenToPointer(): void {
    // Mantener el dedo abre el menú: al soltarlo no debe contar además como un toque.
    this.#host.addEventListener('contextmenu', () => {
      this.#drag = null;
    });
    let dragged = false;
    let pressed: PickedPlace | null = null;
    this.#host.addEventListener('click', ({ clientX, clientY, shiftKey }) => {
      const place = this.#editCursor.cursor && this.placeFromPoint(clientX, clientY);
      if (!place) return;
      if (!dragged) this.#emit('editPicked', { place, extend: shiftKey });
      else if (pressed?.bar === place.bar) this.#emit('editDragged', { from: pressed, to: place });
    });
    this.#host.addEventListener('pointerdown', ({ clientX, clientY }) => {
      dragged = false;
      pressed = this.placeFromPoint(clientX, clientY);
    });
    this.#api.beatMouseDown.on((beat) => {
      this.#drag = { from: beat, to: beat };
    });
    this.#api.beatMouseMove.on((beat) => {
      if (!this.#drag || this.#drag.to === beat) return;
      dragged = true;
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
        // Editando importa el punto exacto, y ese llega con el clic.
        if (this.#editCursor.cursor) return;
        const tick = this.#api.tickCache?.getBeatStart(drag.from) ?? 0;
        if (this.#api.playerState !== alphaTab.synth.PlayerState.Playing)
          this.#speaker.playBeat(drag.from);
        this.#emit('beatClicked', { barIndex: from, tick });
      } else {
        const to = barOf(drag.to);
        // Editando, dentro de un compás se eligen sus tiempos, y eso llega con el clic.
        if (this.#editCursor.cursor && from === to) return;
        const range = beatLoop(this.#api.tickCache, drag.from, drag.to);
        if (this.#editCursor.cursor) delete range.offsets;
        this.#emit('barsSelected', { ...range, track: drag.from.voice.bar.staff.track.index });
      }
    });
  }
}
