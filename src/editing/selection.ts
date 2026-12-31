import type { BeatPlace, EditCursor, Span } from '../domain/editing';

/** Los tiempos elegidos: desde donde se empezó a elegir hasta el cursor. */
export class Selection {
  #anchor: BeatPlace | null = null;
  /** Moverse sigue eligiendo, sin mantener Mayús. */
  #choosing = false;
  /** Este movimiento elige. */
  #extending = false;

  get anchor(): BeatPlace | null {
    return this.#anchor;
  }

  get choosing(): boolean {
    return this.#choosing;
  }

  spanTo({ bar, beat }: BeatPlace): Span | null {
    const anchor = this.#anchor;
    if (!anchor) return null;
    const cursor = { bar, beat };
    const back = bar < anchor.bar || (bar === anchor.bar && beat < anchor.beat);
    return back ? { from: cursor, to: anchor } : { from: anchor, to: cursor };
  }

  start({ bar, beat }: BeatPlace): void {
    this.#anchor = { bar, beat };
  }

  /** Para elegir sin teclado: hasta soltarla, moverse lleva la selección. */
  keepChoosing(at: BeatPlace): void {
    this.#choosing = true;
    this.start(at);
  }

  extend(at: BeatPlace, move: () => void): void {
    if (!this.#anchor) this.start(at);
    this.#extending = true;
    try {
      move();
    } finally {
      this.#extending = false;
    }
  }

  drop(): void {
    this.#anchor = null;
    this.#choosing = false;
  }

  /** Un movimiento cualquiera la suelta. Lo elegido es de una sola voz: en otra, empieza de nuevo. */
  follow(before: EditCursor, now: EditCursor): void {
    if (!this.#anchor) return;
    if (!this.#extending && !this.#choosing) this.#anchor = null;
    else if (now.track !== before.track || now.staff !== before.staff || now.voice !== before.voice)
      this.start(now);
  }
}
