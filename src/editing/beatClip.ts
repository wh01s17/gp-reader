import * as alphaTab from '@coderline/alphatab';
import type { Span } from '../domain/editing';
import type { EditContext } from '../engine/editable';
import { fillOf, isBlank } from '../engine/fill';
import { renumber } from '../engine/simile';
import { ensureVoice, openBars } from './bars';
import { bringChords, type Clip, canPaste, cloneOf, copyBars, settle } from './clipboard';
import { ScoreCommand, untie } from './commands';
import { beatsBetween } from './passage';
import { beatsOf } from './reading';
import { keepLyrics, noteWords, type Words } from './words';

const { Beat, Duration, SimileMark } = alphaTab.model;
type Beat = alphaTab.model.Beat;
type Staff = alphaTab.model.Staff;
type Voice = alphaTab.model.Voice;

/** Copiar y pegar unos tiempos, y no compases enteros. */

/** Hasta dónde llega una ligadura. */
const TIE_BARS = 4;

/** `null` si entre esos dos no hay nada escrito. */
export function copyBeats(
  context: EditContext,
  staff: Staff,
  voice: number,
  span: Span,
): Clip | null {
  const count = beatsBetween(staff, voice, span).length;
  if (!count) return null;
  const { from, to } = span;
  const clip = copyBars(context, { start: from.bar, end: to.bar }, staff.track);
  const inside = {
    from: { ...from, bar: 0 },
    to: { ...to, bar: to.bar - from.bar },
  };
  return { ...clip, passage: { staff: staff.index, voice, span: inside, count } };
}

/** De redonda a semifusa. */
const LENGTHS = [
  [Duration.Whole, 3840],
  [Duration.Half, 1920],
  [Duration.Quarter, 960],
  [Duration.Eighth, 480],
  [Duration.Sixteenth, 240],
  [Duration.ThirtySecond, 120],
  [Duration.SixtyFourth, 60],
] as const;

/** Silencios que suman ese tiempo. Lo que sobra de un tresillo se completa con otros del mismo. */
export function restsFor(ticks: number): Beat[] {
  const rests: Beat[] = [];
  let left = ticks;
  while (left > 1) {
    const odd = left % 60;
    const triplet = odd > 1 && odd < 59;
    const length = (each: number) => (triplet ? (each * 2) / 3 : each);
    const found = LENGTHS.find(([, each]) => length(each) <= left + 1);
    if (!found) break;
    const rest = new Beat();
    rest.isEmpty = false;
    rest.duration = found[0];
    if (triplet) {
      rest.tupletNumerator = 3;
      rest.tupletDenominator = 2;
    }
    rests.push(rest);
    left -= length(found[1]);
  }
  return rests;
}

/** Cambia por esos tiempos lo que ocupaba su lugar. Lo que quede a medias se completa con silencios. */
function overwrite(voice: Voice, index: number, beats: Beat[], dropped: Set<Beat>): void {
  const blank = voice.beats.every(isBlank);
  const before = blank ? [] : voice.beats.slice(0, index);
  const after = blank ? [] : voice.beats.slice(index);
  let free = beats.reduce((sum, beat) => sum + beat.displayDuration, 0);
  while (after.length && free > 1) {
    const beat = after.shift();
    if (!beat) break;
    free -= beat.displayDuration;
    dropped.add(beat);
  }
  voice.beats = [...before, ...beats, ...restsFor(-free), ...after];
  voice.beats.forEach((beat, i) => {
    beat.voice = voice;
    beat.index = i;
  });
  voice.bar.simileMark = SimileMark.None;
}

export interface Pasted {
  command: ScoreCommand;
  /** El último pegado, después de ejecutar. */
  last(): Beat | undefined;
}

/**
 * Pega desde ese tiempo, encima de lo que haya. Lo que no cabe en el compás sigue en el próximo, y si la canción
 * se acaba, se alarga. Con `insert`, desde el inicio de un compás nuevo.
 */
export function pasteBeats(
  voice: Voice,
  index: number,
  clip: Clip,
  insert: boolean,
): Pasted | null {
  const { passage } = clip;
  const near = voice.bar;
  const { staff } = near;
  const { score } = staff.track;
  const from = passage && clip.readings[0]?.[passage.staff];
  if (!passage || !from || !canPaste(clip, near)) return null;
  const settings = new alphaTab.Settings();
  let last: Beat | undefined;
  const words: Words = new Map();
  const paste = () => {
    const copy = cloneOf(clip.score, settings).tracks[0]?.staves[passage.staff];
    if (!copy) return;
    const beats = beatsBetween(copy, passage.voice, passage.span);
    // Lo ligado a algo que no se copió vuelve a sonar.
    const chosen = new Set(beats);
    for (const note of beats.flatMap((beat) => beat.notes))
      if (note.tieOrigin && !chosen.has(note.tieOrigin.beat)) untie(note);
    noteWords(words, beats);
    settle(beats, from, staff);
    renumber(beats);
    bringChords(copy, staff);
    last = beats.at(-1);
    if (insert) openBars(score, near.index, 1);
    const dropped = new Set<Beat>();
    let bar = insert ? near.index - 1 : near.index;
    let at = insert ? 0 : index;
    while (beats.length) {
      if (bar >= score.masterBars.length) openBars(score, bar, 1);
      ensureVoice(staff, voice.index);
      const target = staff.bars[bar]?.voices[voice.index];
      if (!target) break;
      const needs = fillOf(target).needs;
      let position = target.beats
        .slice(0, at)
        .reduce((sum, beat) => sum + (isBlank(beat) ? 0 : beat.displayDuration), 0);
      const here: Beat[] = [];
      // Al menos uno: un compás ya lleno no detiene a los demás.
      while (beats[0] && (position < needs - 1 || (!here.length && at === 0))) {
        position += beats[0].displayDuration;
        here.push(beats[0]);
        beats.shift();
      }
      overwrite(target, at, here, dropped);
      bar++;
      at = 0;
    }
    // Lo que seguía ligado a lo que ya no está.
    for (const note of beatsOf(staff.bars).flatMap((beat) => beat.notes))
      if (note.tieOrigin && dropped.has(note.tieOrigin.beat)) untie(note);
  };
  const source = clip.score.tracks[0]?.staves[passage.staff];
  const ticks = source
    ? beatsBetween(source, passage.voice, passage.span).reduce((n, b) => n + b.displayDuration, 0)
    : 0;
  const room = score.masterBars
    .slice(near.index + 1)
    .reduce((sum, bar) => sum + bar.calculateDuration(false), 0);
  // Agregar compases cambia todas las pistas.
  const scope =
    insert || ticks > room
      ? {
          staves: score.tracks.flatMap((track) => track.staves),
          from: near.index - TIE_BARS,
        }
      : { staves: [staff] };
  const label = `Pegar ${passage.count > 1 ? 'tiempos' : 'tiempo'}`;
  const mutate = () => keepLyrics(scope.staves, paste, words);
  return { command: new ScoreCommand(label, near, mutate, scope), last: () => last };
}
