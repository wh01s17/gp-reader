import { drumName, isSameDrum } from './drums';
import { handPath, type Place } from './handPath';
import { instrumentName } from './instruments';
import type { MidiPart, MidiSong } from './midiFile';
import { figuresIn, type Pulse, QUARTER_PARTS, stepOf } from './rhythm';

/** De un MIDI a la notación de texto que lee alphaTab: compases, figuras y, si hay cuerdas, trastes. */

interface Bar {
  start: number;
  length: number;
  numerator: number;
  denominator: number;
  pulses: Pulse[];
}

/** Lo que suena a la vez, hasta el próximo golpe o silencio. */
interface Moment {
  start: number;
  end: number;
  midis: number[];
}

const MAX_BARS = 2000;

function barsOf({ parts, meters }: MidiSong): Bar[] {
  const last = Math.max(...parts.flatMap(({ notes }) => notes.map((note) => note.start)));
  // Una nota en el borde puede quedar al inicio del compás siguiente.
  const end = Math.round(last * 8) * (QUARTER_PARTS / 8);
  const bars: Bar[] = [];
  let start = 0;
  while (start <= end && bars.length < MAX_BARS) {
    const now = meters.findLast(({ at }) => at * QUARTER_PARTS <= start + 1);
    const { numerator, denominator } =
      now && now.denominator <= 32 && now.numerator <= 32 ? now : { numerator: 4, denominator: 4 };
    const length = (numerator * 4 * QUARTER_PARTS) / denominator;
    const compound = denominator === 8 && numerator % 3 === 0;
    const pulse = compound ? QUARTER_PARTS * 1.5 : QUARTER_PARTS;
    const pulses: Pulse[] = [];
    for (let at = 0; at < length; at += pulse)
      pulses.push({ start: start + at, length: Math.min(pulse, length - at), compound });
    bars.push({ start, length, numerator, denominator, pulses });
    start += length;
  }
  return bars;
}

/** Los bpm de cada compás: el promedio, porque al tocar libre puede haber un cambio por nota. */
function tempoOf(bar: Bar, tempos: MidiSong['tempos']): number {
  const [from, to] = [bar.start / QUARTER_PARTS, (bar.start + bar.length) / QUARTER_PARTS];
  let at = from;
  let bpm = tempos.findLast((each) => each.at <= from + 0.01)?.bpm ?? 120;
  let minutes = 0;
  for (const next of tempos) {
    if (next.at <= from + 0.01 || next.at >= to) continue;
    minutes += (next.at - at) / bpm;
    ({ at, bpm } = next);
  }
  minutes += (to - at) / bpm;
  return Math.min(500, Math.max(10, Math.round((to - from) / minutes)));
}

interface Rhythm {
  moments: Moment[];
  stepAt: (pulse: Pulse) => number;
}

/** Cada nota en su lugar de la cuadrícula. Lo que sigue sonando bajo otra nota termina ahí: hay una sola voz. */
function rhythmOf(notes: MidiPart['notes'], bars: readonly Bar[], drums: boolean): Rhythm {
  const pulses = bars.flatMap((bar) => bar.pulses);
  const onsets = new Map<Pulse, number[]>();
  let i = 0;
  const pulseAt = (at: number): Pulse | undefined => {
    // Casi siempre es el mismo o el que sigue.
    if (at < (pulses[i]?.start ?? 0)) i = 0;
    while (i < pulses.length - 1 && at >= (pulses[i + 1]?.start ?? 0)) i++;
    return pulses[i];
  };
  for (const { start } of notes) {
    const pulse = pulseAt(start * QUARTER_PARTS);
    if (!pulse) continue;
    const all = onsets.get(pulse);
    if (all) all.push(start * QUARTER_PARTS);
    else onsets.set(pulse, [start * QUARTER_PARTS]);
  }
  const steps = new Map(pulses.map((pulse) => [pulse, stepOf(pulse, onsets.get(pulse) ?? [])]));
  const stepAt = (pulse: Pulse) => steps.get(pulse) ?? 12;
  const snap = (at: number): number => {
    const pulse = pulseAt(at);
    if (!pulse) return 0;
    const step = stepAt(pulse);
    const to = Math.round((at - pulse.start) / step) * step;
    return pulse.start + Math.min(pulse.length, to);
  };

  const places = new Map<number, { midis: Set<number>; end: number }>();
  for (const note of notes) {
    const start = snap(note.start * QUARTER_PARTS);
    const end = snap(note.end * QUARTER_PARTS);
    const place = places.get(start) ?? { midis: new Set<number>(), end };
    place.midis.add(note.midi);
    place.end = Math.max(place.end, end);
    places.set(start, place);
  }
  const songEnd = (bars.at(-1)?.start ?? 0) + (bars.at(-1)?.length ?? 0);
  const starts = [...places.keys()].filter((at) => at < songEnd).sort((a, b) => a - b);
  const moments = starts.map((start, n): Moment => {
    const { midis, end } = places.get(start) ?? { midis: new Set<number>(), end: start };
    const next = starts[n + 1] ?? songEnd;
    const pulse = pulseAt(start);
    const pulseEnd = pulse ? pulse.start + pulse.length : next;
    let until = Math.min(end, next);
    // Un golpe no dura: basta con que llene su pulso.
    if (drums) until = Math.min(next, pulseEnd);
    // Lo que se suelta un poco antes de la nota siguiente es forma de tocar, no un silencio.
    else if ((until - start) * 2 >= next - start && next - until < QUARTER_PARTS) until = next;
    if (until <= start) until = Math.min(next, pulseEnd);
    return { start, end: until, midis: [...midis].sort((a, b) => a - b) };
  });
  return { moments, stepAt };
}

const GUITARS = [
  [64, 59, 55, 50, 45, 40],
  [64, 59, 55, 50, 45, 38],
  [63, 58, 54, 49, 44, 39],
  [62, 57, 53, 48, 43, 38],
  [62, 57, 53, 48, 43, 36],
  [64, 59, 55, 50, 45, 40, 35],
  [64, 59, 55, 50, 45, 40, 35, 30],
];
const BASSES = [
  [43, 38, 33, 28],
  [43, 38, 33, 26],
  [41, 36, 31, 24],
  [43, 38, 33, 28, 23],
];
/** Con más momentos que esto sin forma de tocarlos, no es una parte para ese instrumento. */
const MOST_AWKWARD = 0.05;

interface Fingering {
  tuning: number[];
  /** Por momento. */
  places: Place[][];
}

/** `null` si con cuerdas no se puede tocar: va solo en partitura. */
function fingeringOf(part: MidiPart, moments: readonly Moment[]): Fingering | null {
  const { program, drums } = part;
  if (drums || program < 24 || program > 39) return null;
  const tunings = program < 32 ? GUITARS : BASSES;
  const lowest = Math.min(...moments.map(({ midis }) => midis[0] ?? 127));
  const highest = Math.max(...moments.map(({ midis }) => midis.at(-1) ?? 0));
  const tuning = tunings.find((strings) => (strings.at(-1) ?? 0) <= lowest);
  if (!tuning || highest > (tuning[0] ?? 0) + 24) return null;
  const path = handPath(moments, tuning, 0);
  const awkward = path.filter((places) => !places).length;
  if (awkward > moments.length * MOST_AWKWARD) return null;
  const places = path.map((found, i) => found ?? spread(moments[i]?.midis ?? [], tuning));
  return { tuning, places };
}

/** Un acorde que la mano no alcanza: cada nota en una cuerda libre, de la más aguda a la más grave. */
function spread(midis: readonly number[], tuning: readonly number[]): Place[] {
  const places: Place[] = [];
  for (const midi of [...midis].reverse()) {
    const string = tuning.findIndex(
      (open, i) =>
        midi >= open && midi <= open + 24 && !places.some((place) => place.string === i + 1),
    );
    if (string >= 0) places.push({ string: string + 1, fret: midi - (tuning[string] ?? 0) });
  }
  return places;
}

const NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
const pitch = (midi: number) => {
  // Por debajo de esa octava la notación no llega.
  const reachable = Math.max(12 + (midi % 12), midi);
  return `${NAMES[reachable % 12]}${Math.floor(reachable / 12) - 1}`;
};
const MAJOR = ['cb', 'gb', 'db', 'ab', 'eb', 'bb', 'f', 'c', 'g', 'd', 'a', 'e', 'b', 'f#', 'c#'];
const MINOR = ['ab', 'eb', 'bb', 'f', 'c', 'g', 'd', 'a', 'e', 'b', 'f#', 'c#', 'g#', 'd#', 'a#'];
const keyText = ({ fifths, minor }: MidiSong['keys'][number]) =>
  `\\ks ${(minor ? MINOR : MAJOR)[fifths + 7]}${minor ? 'minor' : 'major'}`;
const quote = (text: string) => `"${text.replaceAll('\\', '\\\\').replaceAll('"', '\\"')}"`;

const DYNAMICS = ['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'];
/** Una para toda la parte: la fuerza cambia en cada nota, y escribirla sería ilegible. */
function dynamicOf({ notes }: MidiPart): string {
  const forces = notes.map((note) => note.force).sort((a, b) => a - b);
  const middle = forces[forces.length >> 1] ?? 95;
  return DYNAMICS[Math.min(7, Math.max(0, Math.round((middle - 15) / 16)))] ?? 'f';
}

/** Los compases de un pentagrama, en texto. */
function write(
  { moments, stepAt }: Rhythm,
  bars: readonly Bar[],
  notesOf: (moment: Moment, index: number) => string[],
  dynamic: string,
  heading: (bar: Bar, index: number) => string,
): string {
  let i = 0;
  let marked = false;
  const written = bars.map((bar, index) => {
    const end = bar.start + bar.length;
    const beats: string[] = [];
    const fill = (from: number, to: number, notes: string[], continues: boolean) => {
      let tied = continues;
      for (const { duration, dotted, triplet } of figuresIn(from, to, bar.pulses, stepAt)) {
        const effects = [dotted && 'd', triplet && 'tu 3'].filter(Boolean);
        if (notes.length && !marked) {
          effects.push(`dy ${dynamic}`);
          marked = true;
        }
        const body = notes.length
          ? `(${notes.map((note) => (tied ? `${note}{t}` : note)).join(' ')})`
          : 'r';
        beats.push(`${body}.${duration}${effects.length ? `{${effects.join(' ')}}` : ''}`);
        tied = notes.length > 0;
      }
    };
    let at = bar.start;
    while (i < moments.length) {
      const moment = moments[i];
      if (!moment || moment.start >= end) break;
      const from = Math.max(moment.start, bar.start);
      fill(at, from, [], false);
      at = Math.min(moment.end, end);
      fill(from, at, notesOf(moment, i), moment.start < bar.start);
      // Lo que cruza la barra sigue en el próximo compás.
      if (moment.end > end) break;
      i++;
    }
    // Un compás callado queda vacío, y no con silencios que ya dicen lo mismo.
    if (beats.length) fill(at, end, [], false);
    return `${heading(bar, index)}${beats.join(' ') || '()'}`;
  });
  return written.join(' |\n');
}

const MIDDLE_C = 60;
/** Teclados: con música a los dos lados del Do central van en dos pentagramas. */
function handsOf({ program, notes }: MidiPart): MidiPart['notes'][] {
  const low = notes.filter((note) => note.midi < MIDDLE_C);
  const high = notes.filter((note) => note.midi >= MIDDLE_C);
  const both = Math.min(low.length, high.length) >= notes.length / 10;
  return program < 8 && both ? [high, low] : [notes];
}

export function midiToTex(song: MidiSong): string {
  const bars = barsOf(song);
  const marks = (first: boolean) => {
    let before: Bar | undefined;
    let key = '';
    let tempo = 0;
    return (bar: Bar, index: number): string => {
      const words: string[] = [];
      if (first) {
        const bpm = tempoOf(bar, song.tempos);
        if (bpm !== tempo) words.push(`\\tempo ${bpm}`);
        tempo = bpm;
      }
      if (before?.numerator !== bar.numerator || before.denominator !== bar.denominator)
        words.push(`\\ts ${bar.numerator} ${bar.denominator}`);
      before = bar;
      const signature = song.keys.findLast(({ at }) => at * QUARTER_PARTS <= bar.start + 1);
      const text = keyText(signature ?? { at: 0, fifths: 0, minor: false });
      if (text !== key) words.push(text);
      key = text;
      return words.length ? `${words.join(' ')} ${index ? '' : '\n'}` : '';
    };
  };

  const tracks = song.parts.map((part, index) => {
    const { program, drums } = part;
    const dynamic = dynamicOf(part);
    const name = part.name || (drums ? 'Batería' : instrumentName(program));
    if (drums) {
      const notes = part.notes.filter(({ midi }) => !drumName(midi).startsWith('Golpe '));
      const rhythm = rhythmOf(notes, bars, true);
      const hits = ({ midis }: Moment) =>
        midis
          .filter((midi, i) => !midis.slice(0, i).some((other) => isSameDrum(other, midi)))
          .map(String);
      return `\\track ${quote(name)} \\instrument percussion \\clef neutral\n${write(rhythm, bars, hits, dynamic, marks(!index))}`;
    }
    const whole = rhythmOf(part.notes, bars, false);
    const fingering = fingeringOf(part, whole.moments);
    if (fingering) {
      const { tuning, places } = fingering;
      const frets = (_: Moment, i: number) =>
        (places[i] ?? []).map(({ string, fret }) => `${fret}.${string}`);
      const clef = program < 32 ? 'g2' : 'f4';
      return `\\track ${quote(name)} \\staff {score tabs} \\tuning ${tuning.map(pitch).join(' ')} \\instrument ${program} \\clef ${clef}\n${write(whole, bars, frets, dynamic, marks(!index))}`;
    }
    const hands = handsOf(part);
    const staves = hands.map((notes, hand) => {
      const pitches = notes.map(({ midi }) => midi).sort((a, b) => a - b);
      const low = hands.length > 1 ? hand > 0 : (pitches[pitches.length >> 1] ?? 60) < 57;
      const rhythm = hands.length > 1 ? rhythmOf(notes, bars, false) : whole;
      const names = ({ midis }: Moment) => midis.map(pitch);
      return `\\staff {score} \\tuning none \\instrument ${program} \\clef ${low ? 'f4' : 'g2'}\n${write(rhythm, bars, names, dynamic, marks(!index && !hand))}`;
    });
    return `\\track ${quote(name)} ${staves.join('\n')}`;
  });
  return `\\title ${quote(song.title)}\n.\n${tracks.join('\n')}`;
}
