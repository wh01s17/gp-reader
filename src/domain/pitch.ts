const LETTERS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const LATIN = ['Do', 'Do#', 'Re', 'Re#', 'Mi', 'Fa', 'Fa#', 'Sol', 'Sol#', 'La', 'La#', 'Si'];

export function pitchName(midi: number, latin = false): string {
  return (latin ? LATIN : LETTERS)[((midi % 12) + 12) % 12] ?? '';
}

/** Con octava: 60 es C4. */
export function pitchNameWithOctave(midi: number, latin = false): string {
  return `${pitchName(midi, latin)}${Math.floor(midi / 12) - 1}`;
}

/** De la cuerda más grave a la más aguda, como se dice al afinar: E A D G B E. */
export function tuningLabel(tuning: number[], latin = false): string {
  return [...tuning]
    .reverse()
    .map((midi) => pitchName(midi, latin))
    .join(' ');
}
