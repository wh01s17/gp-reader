import * as alphaTab from '@coderline/alphatab';
import { fixOutputLatency } from './outputLatency';

fixOutputLatency();

/** alphaTab suena unos 14 dB más bajo que la música grabada. */
export const LOUDNESS = 5;
/** Hasta aquí el sonido pasa intacto; de aquí a 1 los picos se redondean. */
const KNEE = 0.75;
/** Lo más fuerte que la curva distingue: una canción muy cargada no llega. */
const CURVE_REACH = 4;
const CURVE_POINTS = 8193;
/** Con grabación no hay dónde poner la curva, y la grabación ya ocupa casi todo el margen. */
export const LOUDNESS_WITH_RECORDING = 2;
/** Tiempo sin sonar antes de soltar la salida de audio. Una nota suelta dura menos. */
const IDLE_MS = 10_000;

/** Qué sale por cada muestra que entra: nunca más de 1, y sin escalones. */
export function soften(sample: number): number {
  const level = Math.abs(sample);
  if (level <= KNEE) return sample;
  return Math.sign(sample) * (KNEE + (1 - KNEE) * Math.tanh((level - KNEE) / (1 - KNEE)));
}

/**
 * Sube el sonido de alphaTab y redondea los picos, para que una canción cargada no sature. Es una
 * curva fija y no un `DynamicsCompressorNode`: ese aplasta los acentos del metrónomo y el primer
 * golpe, y en Firefox más que en Chromium.
 */
export class Speaker {
  readonly #api: alphaTab.AlphaTabApi;
  #context: AudioContext | null = null;
  #idle: ReturnType<typeof setTimeout> | undefined;

  constructor(api: alphaTab.AlphaTabApi) {
    this.#api = api;
  }

  /** Cada reproductor trae su propio contexto: hay que repetirlo cuando cambia. */
  attach(): void {
    // El reproductor de una grabación no tiene `context`.
    const output = this.#api.player?.output as
      | Partial<alphaTab.synth.IWebAudioSynthOutput>
      | undefined;
    const context = output?.context ?? null;
    if (!output || context === this.#context) return;
    this.#context = context;
    if (!context) return;
    const curve = Float32Array.from({ length: CURVE_POINTS }, (_, i) =>
      soften(((i / (CURVE_POINTS - 1)) * 2 - 1) * CURVE_REACH),
    );
    // La curva de Web Audio se lee entre -1 y 1.
    const boost = new GainNode(context, { gain: LOUDNESS / CURVE_REACH });
    boost.connect(new WaveShaperNode(context, { curve })).connect(context.destination);
    output.destination = boost;
    this.release();
  }

  play(): void {
    this.release();
    this.#api.play();
  }

  playBeat(beat: alphaTab.model.Beat): void {
    this.release();
    this.#api.playBeat(beat);
  }

  /**
   * Suelta la salida de audio si en un rato no suena nada. alphaTab ya no suspende un contexto que
   * se le pidió, pero sí lo reanuda al reproducir.
   */
  release(): void {
    clearTimeout(this.#idle);
    this.#idle = setTimeout(() => {
      const playing = this.#api.playerState === alphaTab.synth.PlayerState.Playing;
      if (!playing && this.#context?.state === 'running') void this.#context.suspend();
    }, IDLE_MS);
  }

  destroy(): void {
    clearTimeout(this.#idle);
    this.#context = null;
  }
}
