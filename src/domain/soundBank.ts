import { LoadError } from './types';

/** Un banco de sonidos propio, sin sus datos. */
export interface SoundBank {
  name: string;
  /** Si suena el metrónomo: una batería propia puede no traer esa nota. */
  click: boolean;
}

/** Más grande no cabe en la memoria de muchos equipos. */
const MAX_BYTES = 512 * 1024 * 1024;
/** El clic del metrónomo es una nota de la batería normal, según General MIDI. */
const DRUM_BANK = 128;
const CLICK_KEY = 33;
/** Números de los generadores en la especificación de SoundFont 2. */
const KEY_RANGE = 43;
const INSTRUMENT = 41;
const SAMPLE = 53;

type Chunk = { start: number; size: number };

const damaged = () =>
  new LoadError('soundfont', 'Este banco está dañado o incompleto. Descárgalo otra vez.');

/** Los trozos de un archivo RIFF, por nombre. Los de las listas quedan al mismo nivel. */
function chunksOf(view: DataView): Map<string, Chunk> {
  const word = (at: number) =>
    String.fromCharCode(...[0, 1, 2, 3].map((i) => view.getUint8(at + i)));
  const chunks = new Map<string, Chunk>();
  const read = (from: number, to: number) => {
    let at = from;
    while (at + 8 <= to) {
      const id = word(at);
      const size = view.getUint32(at + 4, true);
      const start = at + 8;
      if (start + size > to) throw damaged();
      if (id === 'LIST') read(start + 4, start + size);
      else chunks.set(id, { start, size });
      at = start + size + (size % 2);
    }
  };
  if (view.byteLength < 12 || word(0) !== 'RIFF' || word(8) !== 'sfbk')
    throw new LoadError('soundfont', 'Este archivo no es un SoundFont. Elige uno .sf2 o .sf3.');
  const end = 8 + view.getUint32(4, true);
  if (end > view.byteLength) throw damaged();
  read(12, end);
  return chunks;
}

/** Si la batería normal toca el clic. Sin batería propia queda la incluida, que sí lo trae. */
function hasClick(view: DataView, chunkOf: (id: string) => Chunk): boolean {
  const u16 = (at: number) => view.getUint16(at, true);
  /** Las zonas de un preset o instrumento: sus generadores, uno por número. */
  const zones = (
    heads: Chunk,
    width: number,
    field: number,
    bags: Chunk,
    gens: Chunk,
    i: number,
  ) => {
    const bag = (n: number) => u16(heads.start + n * width + field);
    const gen = (n: number) => u16(bags.start + n * 4);
    return Array.from({ length: bag(i + 1) - bag(i) }, (_, z) => {
      const first = gen(bag(i) + z);
      const last = gen(bag(i) + z + 1);
      return new Map(
        Array.from({ length: last - first }, (_, g) => {
          const at = gens.start + (first + g) * 4;
          return [u16(at), u16(at + 2)] as const;
        }),
      );
    });
  };
  const covers = (zone: Map<number, number>, all: Map<number, number> | undefined) => {
    const range = zone.get(KEY_RANGE) ?? all?.get(KEY_RANGE) ?? 0x7f00;
    return (range & 0xff) <= CLICK_KEY && CLICK_KEY <= range >> 8;
  };
  /** Las que suenan con el clic. La primera puede ser solo de valores comunes. */
  const sounding = (all: Map<number, number>[], target: number) => {
    const common = all[0]?.has(target) ? undefined : all[0];
    return all.filter((zone) => zone.has(target) && covers(zone, common));
  };

  const [phdr, pbag, pgen] = ['phdr', 'pbag', 'pgen'].map(chunkOf) as [Chunk, Chunk, Chunk];
  const [inst, ibag, igen] = ['inst', 'ibag', 'igen'].map(chunkOf) as [Chunk, Chunk, Chunk];
  const presets = Array.from({ length: phdr.size / 38 - 1 }, (_, i) => i);
  const drums = presets.find((i) => {
    const at = phdr.start + i * 38;
    return u16(at + 20) === 0 && u16(at + 22) === DRUM_BANK;
  });
  if (drums === undefined) return true;
  return sounding(zones(phdr, 38, 24, pbag, pgen, drums), INSTRUMENT).some((zone) => {
    const instrument = zone.get(INSTRUMENT) ?? 0;
    return sounding(zones(inst, 22, 20, ibag, igen, instrument), SAMPLE).length > 0;
  });
}

/** Revisa un `.sf2` o `.sf3` antes de cargarlo. Lanza un `LoadError` que dice qué pasa. */
export function readSoundBank(bytes: Uint8Array, fileName: string): SoundBank {
  if (bytes.byteLength > MAX_BYTES)
    throw new LoadError('soundfont', 'Este banco pasa de 512 MB y no cabe. Elige uno más liviano.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  try {
    const chunks = chunksOf(view);
    const chunkOf = (id: string) => {
      const chunk = chunks.get(id);
      if (!chunk) throw damaged();
      return chunk;
    };
    const click = hasClick(view, chunkOf);
    const title = chunks.get('INAM');
    const text = title
      ? bytes.subarray(title.start, title.start + title.size)
      : bytes.subarray(0, 0);
    const name = new TextDecoder().decode(text).split('\0')[0]?.trim();
    return { name: name || fileName.replace(/\.sf[23]$/i, ''), click };
  } catch (cause) {
    // Un índice que apunta fuera del archivo.
    throw cause instanceof LoadError ? cause : damaged();
  }
}
