import { CHORD_STEPS, type Chord, chordShape, withoutFifth } from './chords';

/** Trastes por cuerda, desde la más aguda y contados desde la cejilla. `null` no suena. */
export type Frets = (number | null)[];

const REACH = 4;
const FINGERS = 4;
/** Donde empieza la mano más arriba, contando desde la cejuela. */
const HIGHEST = 12;
const SAME_PLACE = 2;
/** Sin cuerdas graves, como un ukelele, el bajo lo pone otro: da lo mismo cuál quede abajo. */
const NO_BASS = 48;

/** Lo que cuesta tocarla: primero las de siempre, después las que piden más mano o suenan incompletas. */
function effort(frets: Frets, tuning: readonly number[], full: readonly number[], root: number) {
  const pressed = frets.filter((fret): fret is number => Boolean(fret));
  const strings = tuning.length;
  const { barre, first: position } = chordShape(
    frets.map((fret, i) => ({ string: i + 1, fret, isDead: false })),
    strings,
    0,
  );
  const low = Math.min(...pressed);
  const fingers = barre ? 1 + pressed.filter((fret) => fret > low).length : pressed.length;
  if (fingers > FINGERS) return null;
  const sounding = frets.flatMap((fret, i) => (fret === null ? [] : [i]));
  const [first = 0, last = 0] = [sounding[0], sounding.at(-1)];
  const inside = last - first + 1 - sounding.length;
  const open = frets.filter((fret) => fret === 0).length;
  const steps = new Set(
    sounding.map((i) => ((((tuning[i] ?? 0) + (frets[i] ?? 0) - root) % 12) + 12) % 12),
  );
  return (
    (position - 1) * 0.35 +
    fingers * 0.4 +
    (barre ? 0.6 : 0) +
    (pressed.length ? Math.max(...pressed) - low : 0) * 0.4 +
    (strings - sounding.length) * 0.9 +
    inside * 3 +
    first * 0.6 +
    // Al aire y lejos de la cejuela, la mano no puede apoyarse.
    open * Math.max(0, Math.max(0, ...pressed) - 3) * 0.7 +
    (full.length - steps.size) * 2
  );
}

/** `small` es `big` sin alguna cuerda: no hace falta ofrecer las dos. */
const within = (small: Frets, big: Frets) =>
  small.every((fret, i) => fret === null || fret === big[i]);

/** Formas de tocar un acorde con esas cuerdas (la más aguda primero), de la más cómoda a la menos. */
export function voicings(
  tuning: readonly number[],
  capo: number,
  { root, type, bass }: Chord,
  count = 8,
): Frets[] {
  const full = CHORD_STEPS[type];
  if (!full || !tuning.length) return [];
  const needed = new Set((withoutFifth(full) ?? full).map((step) => (root + step) % 12));
  const allowed = new Set(full.map((step) => (root + step) % 12));
  const lowest = bass ?? root;
  allowed.add(lowest);
  needed.add(lowest);
  const open = tuning.map((midi) => midi + capo);
  const fits = (string: number, fret: number) => allowed.has(((open[string] ?? 0) + fret) % 12);
  const anyBass = bass === null && Math.min(...open) >= NO_BASS;
  const found = new Map<string, { frets: Frets; cost: number }>();

  function consider(frets: Frets): void {
    const midis = frets.flatMap((fret, i) => (fret === null ? [] : [(open[i] ?? 0) + fret]));
    if (midis.length < Math.min(full?.length === 2 ? 2 : 3, tuning.length)) return;
    if (!anyBass && Math.min(...midis) % 12 !== lowest) return;
    const sounding = new Set(midis.map((midi) => midi % 12));
    for (const pitch of needed) if (!sounding.has(pitch)) return;
    const key = frets.join();
    if (found.has(key)) return;
    const cost = effort(frets, open, full ?? [], root);
    if (cost !== null) found.set(key, { frets, cost });
  }

  function from(position: number, frets: Frets): void {
    const string = frets.length;
    if (string === tuning.length) {
      consider(frets);
      return;
    }
    from(position, [...frets, null]);
    if (fits(string, 0)) from(position, [...frets, 0]);
    for (let fret = position; fret < position + REACH; fret++)
      if (fits(string, fret)) from(position, [...frets, fret]);
  }
  for (let position = 1; position + capo <= HIGHEST; position++) from(position, []);

  const chosen: Frets[] = [];
  /** Cuántas hay ya en cada lugar del mástil: mejor recorrerlo que ver ocho casi iguales. */
  const places = new Map<number, number>();
  for (const { frets } of [...found.values()].sort((a, b) => a.cost - b.cost)) {
    if (chosen.some((each) => within(frets, each) || within(each, frets))) continue;
    const place = Math.min(...frets.map((fret) => fret || Number.POSITIVE_INFINITY));
    const there = places.get(place) ?? 0;
    if (there === SAME_PLACE) continue;
    places.set(place, there + 1);
    chosen.push(frets);
    if (chosen.length === count) break;
  }
  return chosen;
}

/** De la más grave a la más aguda, como se escribe: x32010. Desde el traste 10, con guiones. */
export const fretsText = (frets: Frets): string =>
  [...frets]
    .reverse()
    .map((fret) => fret ?? 'x')
    .join(frets.some((fret) => (fret ?? 0) > 9) ? '-' : '');

/** Sin cuerdas: el acorde cerrado cerca del Do central, y sus inversiones. En MIDI, de grave a agudo. */
export function closedChords({ root, type, bass }: Chord): number[][] {
  const steps = CHORD_STEPS[type];
  if (!steps) return [];
  const base = 60 + (root > 6 ? root - 12 : root);
  const under = bass === null || bass === root ? [] : [48 + bass];
  const notes = steps.map((step) => base + step);
  return notes.map((_, turn) => [
    ...under,
    ...notes.slice(turn),
    ...notes.slice(0, turn).map((midi) => midi + 12),
  ]);
}
