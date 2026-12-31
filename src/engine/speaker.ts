import * as alphaTab from '@coderline/alphatab';

/** alphaTab suena unos 12 dB más bajo que la música grabada. */
const BOOST = 4;
/** Lo que el limitador agrega por su cuenta a lo que no llega a frenar (lo fija Web Audio). */
const LIMITER_MAKEUP = 1.5;
/** El limitador deja pasar un poco del primer golpe: esto le hace sitio. */
const HEADROOM = 0.85;
/** Lo que sube en total una canción que no satura. */
export const LOUDNESS = BOOST * LIMITER_MAKEUP * HEADROOM;
/** Con grabación no hay dónde poner el limitador, y la grabación ya ocupa casi todo el margen. */
export const LOUDNESS_WITH_RECORDING = 2;
/** Tiempo sin sonar antes de soltar la salida de audio. Una nota suelta dura menos. */
const IDLE_MS = 10_000;

/** Sube el sonido de alphaTab y frena los picos, para que una canción cargada no sature. */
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
    const limiter = new DynamicsCompressorNode(context, {
      threshold: -6,
      knee: 0,
      ratio: 20,
      attack: 0.001,
      release: 0.1,
    });
    const boost = new GainNode(context, { gain: BOOST });
    boost
      .connect(limiter)
      .connect(new GainNode(context, { gain: HEADROOM }))
      .connect(context.destination);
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
