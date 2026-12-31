export interface PlayedKey {
  /** En MIDI: 60 es el Do central. */
  midi: number;
  down: boolean;
}

/** Una tecla que se aprieta o se suelta. `null` con cualquier otro mensaje: pedales, reloj, perillas. */
export function readKey(message: ArrayLike<number> | null): PlayedKey | null {
  if (!message || message.length < 3) return null;
  const [status = 0, midi = 0, force = 0] = Array.from(message);
  const kind = status & 0xf0;
  if (kind !== 0x80 && kind !== 0x90) return null;
  // Muchos teclados sueltan una tecla apretándola con fuerza cero.
  return { midi, down: kind === 0x90 && force > 0 };
}
