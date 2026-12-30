/** Más allá de esto sin noticias, el sonido se detuvo o la pestaña estuvo dormida. */
const MAX_GUESS_MS = 150;

/**
 * Posición de la música en cualquier instante. alphaTab la informa cada unos 67 ms; esperar el informe
 * atrasa cada nota hasta ese tiempo, así que entre uno y otro se calcula.
 */
export class Playhead {
  #tick = 0;
  #at = 0;
  #ticksPerMs = 0;
  #shown = 0;

  /** `ticksPerMs` es la velocidad a la que suena ahora. */
  report(tick: number, ticksPerMs: number, now: number): void {
    const advance = tick - this.#tick;
    // Quieto (cuenta previa) o tras un salto (bucle, repetición manual) no se adelanta nada.
    const moving = advance > 0 && advance < ticksPerMs * MAX_GUESS_MS * 2;
    if (!moving) this.#shown = tick;
    this.#tick = tick;
    this.#at = now;
    this.#ticksPerMs = moving ? ticksPerMs : 0;
  }

  reset(tick: number): void {
    this.#tick = tick;
    this.#shown = tick;
    this.#ticksPerMs = 0;
  }

  /** Nunca retrocede por un cálculo que se pasó un poco. */
  tickAt(now: number): number {
    const elapsed = Math.min(MAX_GUESS_MS, Math.max(0, now - this.#at));
    this.#shown = Math.max(this.#shown, this.#tick + elapsed * this.#ticksPerMs);
    return this.#shown;
  }
}
