const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function pitchName(midi: number): string {
  return NAMES[((midi % 12) + 12) % 12] ?? '';
}

/** De la cuerda más grave a la más aguda, como se dice al afinar: E A D G B E. */
export function tuningLabel(tuning: number[]): string {
  return [...tuning].reverse().map(pitchName).join(' ');
}
