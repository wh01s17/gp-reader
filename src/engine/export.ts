import * as alphaTab from '@coderline/alphatab';
import type { TrackMix } from '../domain/types';
import { amplify, toPcm16, wavHeader } from '../domain/wav';
import { dressedCopy } from './orchestraSheet';
import { LOUDNESS } from './speaker';

const SAMPLE_RATE = 44100;
const CHUNK_MS = 2000;

/** Negro sobre blanco, y con los datos que en pantalla ya muestra la cabecera. */
const PAPER = {
  display: {
    layoutMode: 'page',
    resources: {
      mainGlyphColor: '#000000',
      secondaryGlyphColor: '#00000066',
      scoreInfoColor: '#000000',
      staffLineColor: '#777777',
      barSeparatorColor: '#444444',
      barNumberColor: '#555555',
    },
  },
  notation: {
    elements: {
      scoreTitle: true,
      scoreSubTitle: true,
      scoreArtist: true,
      scoreAlbum: true,
      scoreWords: true,
      scoreMusic: true,
      scoreWordsAndMusic: true,
      trackNames: true,
      guitarTuning: true,
    },
  },
};

/** alphaTab imprime al 80 %, y así también junta las notas. */
const PAPER_STRETCH = 0.8;

/** Lo que `sheetFonts.css` declara: la ventana de impresión no hereda los estilos de la página. */
function sheetFontRules(): string {
  const rules: string[] = [];
  for (const { cssRules } of document.styleSheets)
    for (const { cssText } of cssRules)
      if (/font-family: "?Sheet |^\.at-surface\[/.test(cssText)) rules.push(cssText);
  return rules.join('\n');
}

/**
 * Abre una ventana con la hoja y el diálogo de impresión, que también guarda en PDF.
 * `musicFamily`: la tipografía de la hoja, o vacío si es la de alphaTab.
 */
export function printScore(
  api: alphaTab.AlphaTabApi,
  orchestra: boolean,
  musicFamily: string,
): void {
  // alphaTab no devuelve la ventana que abre.
  const open = window.open;
  let paper: Window | null = null;
  window.open = (...args) => {
    paper = open.apply(window, args);
    return paper;
  };
  try {
    const stretchForce = api.settings.display.stretchForce * PAPER_STRETCH;
    if (orchestra && api.score) {
      const { tracks } = dressedCopy(api.score, api.settings);
      const shown = api.tracks.flatMap(({ index }) => tracks[index] ?? []);
      // `print` toma de aquí lo que va a dibujar.
      Object.defineProperty(api, 'tracks', { value: shown, configurable: true });
    }
    api.print('190mm', { ...PAPER, display: { ...PAPER.display, stretchForce } });
  } finally {
    // Vuelve a verse la de la clase.
    Reflect.deleteProperty(api, 'tracks');
    window.open = open;
  }
  const page = (paper as Window | null)?.document;
  if (!page) return;
  const style = page.createElement('style');
  style.textContent = sheetFontRules();
  page.head.append(style);
  page.body.style.setProperty('--music-font', musicFamily);
}

/** Un archivo MIDI tiene 16 canales: las baterías vuelven al suyo mientras se escribe. */
export function downloadMidi(api: alphaTab.AlphaTabApi): void {
  const drums = api.score?.tracks.filter((track) => track.isPercussion) ?? [];
  const channels = drums.map((track) => track.playbackInfo.primaryChannel);
  const assign = (channelOf: (i: number) => number) => {
    drums.forEach((track, i) => {
      track.playbackInfo.primaryChannel = channelOf(i);
      track.playbackInfo.secondaryChannel = channelOf(i);
    });
  };
  assign(() => 9);
  try {
    api.downloadMidi();
  } finally {
    assign((i) => channels[i] ?? 9);
  }
}

/** El sonido de la canción, o del tramo, con la mezcla que se oye ahora. */
export async function renderWav(
  api: alphaTab.AlphaTabApi,
  mixes: TrackMix[],
  range: { start: number; end: number } | null,
  onProgress: (fraction: number) => void,
  signal: AbortSignal,
): Promise<Blob> {
  const options = new alphaTab.synth.AudioExportOptions();
  options.sampleRate = SAMPLE_RATE;
  options.masterVolume = 1;
  const anySolo = mixes.some((mix) => mix.solo);
  mixes.forEach((mix, i) => {
    const audible = !mix.mute && (!anySolo || mix.solo);
    options.trackVolume.set(i, audible ? mix.volume : 0);
    if (mix.balance !== null) options.trackBalance.set(i, mix.balance * 16);
    if (mix.program !== null) options.trackProgram.set(i, mix.program);
    if (mix.transpose) options.trackTranspositionPitches.set(i, mix.transpose);
  });
  if (range) {
    options.playbackRange = new alphaTab.synth.PlaybackRange();
    options.playbackRange.startTick = range.start;
    options.playbackRange.endTick = range.end;
  }

  const exporter = await api.exportAudio(options);
  const parts: Int16Array<ArrayBuffer>[] = [];
  let bytes = 0;
  try {
    for (;;) {
      signal.throwIfAborted();
      const chunk = await exporter.render(CHUNK_MS);
      if (!chunk) break;
      const pcm = toPcm16(chunk.samples);
      parts.push(pcm);
      bytes += pcm.byteLength;
      const from = range?.start ?? 0;
      const to = range?.end ?? chunk.endTick;
      onProgress(Math.min(1, Math.max(0, (chunk.currentTick - from) / (to - from))));
    }
  } finally {
    exporter.destroy();
  }
  amplify(parts, LOUDNESS);
  return new Blob([wavHeader(bytes, SAMPLE_RATE), ...parts], { type: 'audio/wav' });
}
