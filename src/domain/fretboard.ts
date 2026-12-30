export const MIN_FRETS = 24;

/**
 * Posición de la barra de un traste, de 0 (cejuela) a 1 (último traste). Los trastes se achican hacia
 * el cuerpo, pero la mitad de lo que lo hacen en una guitarra: así aún cabe una nota en el 24.
 */
export function fretWire(fret: number, frets: number): number {
  const at = (n: number) => 1 - 2 ** (-n / 24);
  return at(fret) / at(frets);
}

/** Centro del espacio donde va el dedo, justo antes de la barra. */
export function fretCenter(fret: number, frets: number): number {
  return (fretWire(fret - 1, frets) + fretWire(fret, frets)) / 2;
}

/** Traste bajo una posición de 0 a 1. A la izquierda de la cejuela es la cuerda al aire. */
export function fretAt(position: number, frets: number): number {
  if (position <= 0) return 0;
  for (let fret = 1; fret <= frets; fret++) if (position <= fretWire(fret, frets)) return fret;
  return frets;
}

const DOTS = [3, 5, 7, 9];

export function fretMarkers(frets: number): { fret: number; double: boolean }[] {
  const markers: { fret: number; double: boolean }[] = [];
  for (let fret = 1; fret <= frets; fret++) {
    if (fret % 12 === 0) markers.push({ fret, double: true });
    else if (DOTS.includes(fret % 12)) markers.push({ fret, double: false });
  }
  return markers;
}
