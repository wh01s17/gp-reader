import { fretAt, fretCenter } from '../../domain/fretboard';

/** Márgenes fijos en píxeles: la cuerda al aire, a un lado, y los números, abajo. */
export const GUTTER = 34;
export const NUMBERS = 20;

/** De traste y cuerda a píxeles, y al revés. La cuerda 1, la más aguda, va arriba como en la tablatura. */
export function neckGeometry(
  width: number,
  height: number,
  strings: number,
  frets: number,
  leftHanded: boolean,
) {
  const length = Math.max(1, width - GUTTER);
  const boardHeight = Math.max(1, height - NUMBERS);
  const row = boardHeight / strings;
  const radius = Math.min(row * 0.46, 13);
  const x = (position: number) => {
    const px = GUTTER + position * length;
    return leftHanded ? width - px : px;
  };
  return {
    width,
    strings,
    frets,
    length,
    boardHeight,
    radius,
    /** Letra más grande, en píxeles, con la que un nombre cabe en el círculo: "C#" ocupa el doble que "C". */
    labelSize: (name: string) => Math.max(9, (radius * 2.5) / name.length),
    /** `position` va de 0, la cejuela, a 1, el último traste. */
    x,
    /** Donde va el dedo. La cuerda al aire se marca al otro lado de la cejuela. */
    fretX: (fret: number) => x(fret > 0 ? fretCenter(fret, frets) : (-GUTTER / 2 - 1) / length),
    stringY: (string: number) => (string - 0.5) * row,
    at(px: number, py: number) {
      const fromNut = (leftHanded ? width - px : px) - GUTTER;
      return {
        fret: fretAt(fromNut / length, frets),
        string: Math.min(strings, Math.max(1, Math.ceil(py / row))),
      };
    },
  };
}

export type NeckGeometry = ReturnType<typeof neckGeometry>;
