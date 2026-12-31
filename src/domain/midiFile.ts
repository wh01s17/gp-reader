/** Lee un archivo MIDI: qué suena, cuándo y con qué, sin compases ni figuras. */

export interface MidiNote {
  midi: number;
  /** En negras desde el principio. */
  start: number;
  end: number;
  /** De 1 a 127. */
  force: number;
}

export interface MidiPart {
  name: string;
  /** General MIDI, desde 0. En la batería no dice nada. */
  program: number;
  drums: boolean;
  /** Por comienzo y, a la vez, de grave a aguda. */
  notes: MidiNote[];
}

export interface MidiSong {
  title: string;
  parts: MidiPart[];
  /** Todos con `at` en negras y en orden. */
  tempos: { at: number; bpm: number }[];
  meters: { at: number; numerator: number; denominator: number }[];
  keys: { at: number; fifths: number; minor: boolean }[];
}

const DRUM_CHANNEL = 9;

class Reader {
  #at = 0;
  constructor(readonly bytes: Uint8Array) {}

  get done(): boolean {
    return this.#at >= this.bytes.length;
  }

  byte(): number {
    const value = this.bytes[this.#at++];
    if (value === undefined) throw new Error('Truncated MIDI file');
    return value;
  }

  peek(): number {
    return this.bytes[this.#at] ?? 0;
  }

  number(size: number): number {
    let value = 0;
    for (let i = 0; i < size; i++) value = value * 256 + this.byte();
    return value;
  }

  /** Siete bits por byte; el octavo dice si sigue. */
  length(): number {
    let value = 0;
    for (let i = 0; i < 4; i++) {
      const byte = this.byte();
      value = value * 128 + (byte & 0x7f);
      if (byte < 0x80) break;
    }
    return value;
  }

  /** Hasta donde haya: a algunos archivos les falta el final. */
  take(size: number): Uint8Array {
    const part = this.bytes.subarray(this.#at, this.#at + size);
    this.#at += size;
    return part;
  }
}

function readText(data: Uint8Array): string {
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(data);
  } catch {
    text = new TextDecoder('windows-1252').decode(data);
  }
  // biome-ignore lint/suspicious/noControlCharactersInRegex: some programs pad names with them
  return text.replace(/[\u0000-\u001f]+/g, ' ').trim();
}

interface Track {
  name: string;
  parts: Map<number, MidiPart>;
}

function readTrack(data: Uint8Array, perQuarter: number, song: MidiSong): Track {
  const reader = new Reader(data);
  const track: Track = { name: '', parts: new Map() };
  const programs = new Map<number, number>();
  const open = new Map<number, MidiNote[]>();
  let ticks = 0;
  let status = 0;

  const partOf = (channel: number): MidiPart => {
    let part = track.parts.get(channel);
    if (!part) {
      const drums = channel === DRUM_CHANNEL;
      part = { name: '', program: programs.get(channel) ?? 0, drums, notes: [] };
      track.parts.set(channel, part);
    }
    return part;
  };
  const close = (key: number, at: number): void => {
    const note = open.get(key)?.shift();
    if (note) note.end = at;
  };

  function meta(at: number): void {
    const type = reader.byte();
    const body = reader.take(reader.length());
    const [a = 0, b = 0, c = 0] = body;
    if (type === 0x03 && !track.name) track.name = readText(body);
    else if (type === 0x51 && body.length >= 3) {
      const micros = a * 65536 + b * 256 + c;
      if (micros) song.tempos.push({ at, bpm: 60_000_000 / micros });
    } else if (type === 0x58 && body.length >= 2 && a && b <= 6)
      song.meters.push({ at, numerator: a, denominator: 2 ** b });
    else if (type === 0x59 && body.length >= 2) {
      const fifths = a > 127 ? a - 256 : a;
      if (Math.abs(fifths) <= 7) song.keys.push({ at, fifths, minor: b === 1 });
    }
  }

  try {
    while (!reader.done) {
      ticks += reader.length();
      const at = ticks / perQuarter;
      // Sin estado propio, el mensaje repite el del anterior.
      if (reader.peek() >= 0x80) status = reader.byte();
      if (status === 0xff) {
        meta(at);
        continue;
      }
      if (status >= 0xf0) {
        reader.take(reader.length());
        continue;
      }
      const kind = status & 0xf0;
      if (!kind) throw new Error('Message without status');
      const channel = status & 0x0f;
      const first = reader.byte() & 0x7f;
      const second = kind === 0xc0 || kind === 0xd0 ? 0 : reader.byte() & 0x7f;
      const key = channel * 128 + first;
      if (kind === 0xc0) {
        programs.set(channel, first);
        const part = track.parts.get(channel);
        // Vale el que hay al empezar a tocar: aquí un instrumento no cambia a mitad de la canción.
        if (part && !part.notes.length) part.program = first;
      } else if (kind === 0x90 && second > 0) {
        const note = { midi: first, start: at, end: Number.NaN, force: second };
        partOf(channel).notes.push(note);
        const same = open.get(key);
        if (same) same.push(note);
        else open.set(key, [note]);
      } else if (kind === 0x80 || kind === 0x90) close(key, at);
    }
  } catch (error) {
    // Cortado a la mitad, sirve lo que se alcanzó a leer.
    if (!track.parts.size) throw error;
  }
  for (const { notes } of track.parts.values())
    for (const note of notes) if (Number.isNaN(note.end)) note.end = ticks / perQuarter;
  return track;
}

/** Lanza un error si no se puede leer. Una parte por cada canal de cada pista que tenga notas. */
export function readMidi(bytes: Uint8Array): MidiSong {
  const reader = new Reader(bytes);
  if (reader.number(4) !== 0x4d546864) throw new Error('Not a MIDI file');
  const header = new Reader(reader.take(reader.number(4)));
  header.number(4);
  const division = header.number(2);
  // El otro formato cuenta cuadros de video, no pulsos.
  if (!division || division >= 0x8000) throw new Error('Unsupported MIDI time division');
  const song: MidiSong = { title: '', parts: [], tempos: [], meters: [], keys: [] };
  const tracks: Track[] = [];
  while (!reader.done) {
    let chunk: number;
    let data: Uint8Array;
    try {
      chunk = reader.number(4);
      data = reader.take(reader.number(4));
    } catch {
      break;
    }
    if (chunk === 0x4d54726b) tracks.push(readTrack(data, division, song));
  }
  for (const { name, parts } of tracks) {
    // La primera pista suele traer solo el tempo, y su nombre es el de la canción.
    if (!parts.size) song.title ||= name;
    for (const [, part] of [...parts].sort(([a], [b]) => a - b)) {
      part.name = parts.size > 1 ? '' : name;
      part.notes.sort((a, b) => a.start - b.start || a.midi - b.midi);
      song.parts.push(part);
    }
  }
  for (const list of [song.tempos, song.meters, song.keys]) list.sort((a, b) => a.at - b.at);
  if (!song.parts.length) throw new Error('MIDI file without notes');
  return song;
}
