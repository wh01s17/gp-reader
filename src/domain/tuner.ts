/** Del si grave de un bajo de cinco cuerdas, medio tono abajo, a lo alto de una guitarra. */
const LOWEST_HZ = 27;
const HIGHEST_HZ = 1400;
/** Más bajo que esto es el ruido de la sala. */
const SILENCE = 0.003;
/** Cuánto puede diferir la onda de sí misma un período después. Un ruido difiere mucho más. */
const TOLERANCE = 0.15;

/** Muestras que hacen falta para oír la cuerda más grave. */
export const TUNER_WINDOW = 4096;
/** Con menos desviación nadie oye la diferencia. */
export const IN_TUNE_CENTS = 5;

/**
 * Frecuencia de una nota sostenida, o `null` si hay silencio o ruido. Es el método YIN: el período es el
 * primer desplazamiento con que la onda casi coincide consigo misma, así un armónico fuerte no confunde.
 */
export function detectPitch(samples: Float32Array, sampleRate: number): number | null {
  let power = 0;
  for (const sample of samples) power += sample * sample;
  if (Math.sqrt(power / samples.length) < SILENCE) return null;

  const half = samples.length >> 1;
  const longest = Math.min(half - 1, Math.ceil(sampleRate / LOWEST_HZ));
  const shortest = Math.floor(sampleRate / HIGHEST_HZ);
  const differences = new Float32Array(longest + 2).fill(1);
  let total = 0;
  for (let lag = 1; lag <= longest + 1; lag++) {
    let sum = 0;
    for (let i = 0; i < half; i++) {
      const delta = (samples[i] ?? 0) - (samples[i + lag] ?? 0);
      sum += delta * delta;
    }
    total += sum;
    differences[lag] = total ? (sum * lag) / total : 1;
  }
  const at = (lag: number) => differences[lag] ?? 1;
  let lag = shortest;
  while (lag <= longest && at(lag) >= TOLERANCE) lag++;
  if (lag > longest) return null;
  while (lag < longest && at(lag + 1) < at(lag)) lag++;

  // El mínimo real cae entre dos muestras.
  const [before, here, after] = [at(lag - 1), at(lag), at(lag + 1)];
  const curve = before - 2 * here + after;
  return sampleRate / (lag + (curve ? (before - after) / (2 * curve) : 0));
}

const frequencyOf = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
/** Cuánto más aguda es una frecuencia que una nota, en centésimas de semitono. */
export const centsFrom = (hz: number, midi: number) => 1200 * Math.log2(hz / frequencyOf(midi));

export interface TunerReading {
  /** Qué cuerda se afina, contando desde 0 como en `TrackView.tuning`. `null` sin cuerdas. */
  string: number | null;
  /** Nota a la que hay que llegar. */
  target: number;
  /** Nota más cercana a lo que se oye. */
  heard: number;
  /** Positivo: está aguda y hay que bajar. */
  cents: number;
}

/** Con una cuerda elegida se compara con ella; si no, con la más cercana. */
export function readTuner(hz: number, tuning: number[], chosen: number | null): TunerReading {
  const heard = Math.round(69 + 12 * Math.log2(hz / 440));
  let string = chosen !== null && chosen < tuning.length ? chosen : null;
  if (string === null)
    for (const [i, midi] of tuning.entries())
      if (
        string === null ||
        Math.abs(centsFrom(hz, midi)) < Math.abs(centsFrom(hz, tuning[string] ?? 0))
      )
        string = i;
  const target = string === null ? heard : (tuning[string] ?? heard);
  return { string, target, heard, cents: Math.round(centsFrom(hz, target)) };
}

const MEMORY = 5;
/** Suaviza la aguja: la mediana de las últimas lecturas descarta un salto suelto. */
export class SteadyPitch {
  #recent: number[] = [];

  add(hz: number): number {
    const last = this.#recent.at(-1);
    // Otra cuerda: lo anterior ya no sirve.
    if (last && Math.abs(1200 * Math.log2(hz / last)) > 80) this.#recent = [];
    this.#recent = [...this.#recent, hz].slice(-MEMORY);
    const sorted = [...this.#recent].sort((a, b) => a - b);
    return sorted[sorted.length >> 1] ?? hz;
  }

  clear(): void {
    this.#recent = [];
  }
}
