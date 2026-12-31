import * as alphaTab from '@coderline/alphatab';
import { isBlank } from './fill';
import { farLinks, relink } from './relink';

const { Bar, Beat, JsonConverter, Note, Score, SimileMark, Staff, Track } = alphaTab.model;
type Bar = alphaTab.model.Bar;
type Beat = alphaTab.model.Beat;
type Score = alphaTab.model.Score;
type Voice = alphaTab.model.Voice;

/** Un compás escrito como «igual que antes»: de dónde salen en realidad sus notas. */
export function sourceOf(bar: Bar): Bar {
  if (bar.simileMark === SimileMark.None) return bar;
  const back = bar.simileMark === SimileMark.Simple ? 1 : 2;
  const source = bar.staff.bars[bar.index - back];
  return source ? sourceOf(source) : bar;
}

/** La hoja y el sonido los buscan por su número: el de una copia es el mismo del original. */
export function renumber(beats: Beat[]): void {
  for (const beat of beats) {
    beat.id = new Beat().id;
    for (const note of beat.notes) note.id = new Note().id;
  }
}

/** Un signo, de uno o de dos compases, que ahora se ve con sus notas. */
interface WrittenOut {
  bars: { bar: Bar; source: Bar; mark: alphaTab.model.SimileMark; voices: Voice[] }[];
  /** Cómo eran las notas y las que repiten antes de editar. `null` si nadie ha editado. */
  prints: string[] | null;
}
const writtenOut = new WeakMap<Score, WrittenOut[]>();

/** Esos compases en una canción aparte, para pasarlos por JSON. */
function partOf(bars: Bar[]): Score {
  const [first] = bars;
  const part = new Score();
  if (!first) return part;
  const { staff } = first;
  part.masterBars = bars.map((bar) => bar.masterBar);
  part.tracks = [
    Object.assign(new Track(), staff.track, {
      staves: [Object.assign(new Staff(), staff, { bars })],
    }),
  ];
  return part;
}

/** El paso por JSON copia todo y rehace los enlaces entre esas notas. */
function copyOf(bars: Bar[], settings: alphaTab.Settings): Voice[][] {
  const copy = JsonConverter.jsObjectToScore(JsonConverter.scoreToJsObject(partOf(bars)), settings);
  const copied = copy.tracks[0]?.staves[0]?.bars.map((bar) => bar.voices) ?? [];
  for (const beat of copied.flat().flatMap((voice) => voice.beats)) {
    // Se repite la música, no lo que se anotó ni lo que se canta encima.
    beat.text = null;
    beat.lyrics = null;
  }
  return copied;
}

type Json = Map<string, Json[]>;

/** Lo escrito en un compás. Los enlaces no cuentan: cambian con lo que haya al lado. */
function printOf(bar: Bar): string {
  const alone = Object.assign(new Bar(), bar, {
    voices: bar.voices.filter((voice) => !voice.beats.every(isBlank)),
  });
  const json = JsonConverter.scoreToJsObject(partOf([alone])) as Json;
  const bars = json.get('tracks')?.[0]?.get('staves')?.[0]?.get('bars');
  return JSON.stringify(bars, (key, value) => {
    if (key.endsWith('link')) return undefined;
    return value instanceof Map ? Object.fromEntries(value) : value;
  });
}

const printsOf = ({ bars }: WrittenOut) =>
  bars.flatMap(({ bar, source }) => [printOf(bar), printOf(source)]);

/** Cambia compases y deja al día los enlaces entre notas. */
function rewrite(score: Score, settings: alphaTab.Settings, bars: Bar[], work: () => void): void {
  const staves = [...new Set(bars.map((bar) => bar.staff))];
  const far = staves.map(farLinks);
  work();
  staves.forEach((staff, i) => {
    relink(staff, far[i] ?? new Set());
  });
  score.finish(settings);
}

/** Pone las notas donde el archivo trae el signo de repetir compases. Devuelve si había alguno. */
export function writeOut(score: Score, settings: alphaTab.Settings): boolean {
  const found: WrittenOut[] = [];
  for (const bar of score.tracks.flatMap((track) => track.staves.flatMap((staff) => staff.bars))) {
    const source = sourceOf(bar);
    if (source === bar || source.simileMark) continue;
    const entry = { bar, source, mark: bar.simileMark, voices: bar.voices };
    const last = found.at(-1)?.bars;
    const pair =
      bar.simileMark === SimileMark.SecondOfDouble &&
      last?.length === 1 &&
      last[0]?.mark === SimileMark.FirstOfDouble &&
      last[0].bar === bar.staff.bars[bar.index - 1];
    // Un signo doble es uno solo: se copia junto, con lo que ligue un compás con otro, y vuelve entero o no vuelve.
    if (pair) last.push(entry);
    else found.push({ bars: [entry], prints: null });
  }
  if (!found.length) return false;
  const copies = found.map(({ bars }) =>
    copyOf(
      bars.map(({ source }) => source),
      settings,
    ),
  );
  const changed = found.flatMap(({ bars }) => bars.map(({ bar }) => bar));
  rewrite(score, settings, changed, () => {
    found.forEach(({ bars }, i) => {
      bars.forEach(({ bar }, at) => {
        bar.voices = copies[i]?.[at] ?? bar.voices;
        bar.simileMark = SimileMark.None;
        for (const voice of bar.voices) {
          voice.bar = bar;
          renumber(voice.beats);
        }
      });
    });
  });
  writtenOut.set(score, found);
  return true;
}

/** Antes de la primera edición: contra esto se sabe después qué compases siguen siendo una repetición. */
export function notePrints(score: Score): void {
  for (const each of writtenOut.get(score) ?? []) each.prints ??= printsOf(each);
}

/** Repone los signos de lo que sigue igual que lo que repite. Devuelve cómo volver a las notas. */
function putSigns(score: Score): (() => void)[] {
  const undo: (() => void)[] = [];
  for (const each of writtenOut.get(score) ?? []) {
    const { bars, prints } = each;
    const placed = bars.every(
      ({ bar, source }) =>
        score.tracks.includes(bar.staff.track) &&
        bar.staff.bars[bar.index] === bar &&
        source.staff.bars[source.index] === source &&
        bar.simileMark === SimileMark.None,
    );
    if (!placed || (prints && printsOf(each).join() !== prints.join())) continue;
    const notes = bars.map(({ bar }) => bar.voices);
    const back = () => {
      bars.forEach(({ bar }, i) => {
        bar.voices = notes[i] ?? bar.voices;
        bar.simileMark = SimileMark.None;
      });
    };
    for (const { bar, mark, voices } of bars) {
      bar.voices = voices;
      bar.simileMark = mark;
    }
    // Se agregaron, quitaron o cambiaron compases en medio: el signo ya no diría lo mismo.
    if (bars.every(({ bar, source }) => sourceOf(bar) === source)) undo.push(back);
    else back();
  }
  return undo;
}

/** Vuelve a los signos. Solo si no se ha editado desde `writeOut`. Devuelve si cambió algo. */
export function restoreSigns(score: Score, settings: alphaTab.Settings): boolean {
  const bars = writtenOut.get(score)?.flatMap((each) => each.bars.map(({ bar }) => bar)) ?? [];
  if (!bars.length) return false;
  for (const each of writtenOut.get(score) ?? []) each.prints = null;
  rewrite(score, settings, bars, () => putSigns(score));
  writtenOut.delete(score);
  return true;
}

/** Hace algo con la canción con sus signos: verla con las notas no cambia lo que se guarda. */
export function withSigns<T>(score: Score, work: () => T): T {
  const undo = putSigns(score);
  try {
    return work();
  } finally {
    for (const back of undo) back();
  }
}
