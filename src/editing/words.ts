import * as alphaTab from '@coderline/alphatab';
import type { Verse } from '../domain/editing';
import { ScoreCommand } from './commands';

const { Lyrics, LyricsConnector } = alphaTab.model;
type Bar = alphaTab.model.Bar;
type Beat = alphaTab.model.Beat;
type Lyrics = alphaTab.model.Lyrics;
type LyricsConnector = alphaTab.model.LyricsConnector;
type Staff = alphaTab.model.Staff;

/** Lo que se lee en la hoja y no suena: texto sobre un tiempo y letra. */

export function setText(beat: Beat | undefined, text: string): ScoreCommand | null {
  const wanted = text.trim() || null;
  if (!beat || (beat.text ?? null) === wanted) return null;
  return new ScoreCommand(wanted ? 'Escribir texto' : 'Quitar texto', beat.voice.bar, () => {
    beat.text = wanted;
  });
}

const ofVoice = (staff: Staff, voice: number): Lyrics[] =>
  (staff.lyrics ?? []).filter((verse) => verse.voice === voice);

/** Las estrofas de esa voz. */
export const versesOf = (staff: Staff, voice: number): Verse[] =>
  ofVoice(staff, voice).map(({ text, startBar }) => ({ text, startBar }));

function verse(voice: number, startBar: number): Lyrics {
  const made = new Lyrics();
  made.voice = voice;
  made.startBar = startBar;
  return made;
}

/** La estrofa entera: una sílaba por nota desde ese compás. Vacía, se quita si es la última. */
export function setVerse(
  near: Bar,
  voice: number,
  index: number,
  { text, startBar }: Verse,
): ScoreCommand | null {
  const { staff } = near;
  const now = ofVoice(staff, voice);
  const old = now[index];
  const wanted = text.replace(/\s+$/, '');
  if ((old?.text ?? '') === wanted && (!old || old.startBar === startBar)) return null;
  return new ScoreCommand(
    'Cambiar letra',
    near,
    () => {
      const own = [...now];
      while (own.length < index) own.push(verse(voice, startBar));
      const made = verse(voice, startBar);
      made.text = wanted;
      own[index] = made;
      while (own.length && !own.at(-1)?.syllableCount) own.pop();
      const others = (staff.lyrics ?? []).filter((each) => each.voice !== voice);
      const all = [...others, ...own];
      staff.lyrics = all.length ? all : null;
    },
    // Ninguna nota cambia, pero la hoja entera se acomoda.
    { staves: [staff], from: 0, to: -1 },
  );
}

/** Los que llevan sílaba. */
const sungIn = (staff: Staff, voice: number, startBar: number): Beat[] =>
  staff.bars
    .slice(startBar)
    .flatMap((bar) => bar.voices[voice]?.beats ?? [])
    .filter((beat) => beat.notes.length > 0 || beat.deadSlapped);

interface Kept {
  verse: Lyrics;
  bar: Bar | undefined;
  beats: Beat[];
}

/** Las sílabas de unos tiempos que vienen de otra parte, estrofa por estrofa. */
export type Words = Map<Beat, string[]>;

export function noteWords(words: Words, beats: readonly Beat[]): void {
  for (const beat of beats) words.set(beat, beat.lyrics ?? []);
}

/**
 * alphaTab reparte la letra en orden, nota por nota: con más o menos compases se correría. Aquí cada sílaba se
 * queda en su nota o se va con ella. `work` anota en `words` las de lo que pegue.
 */
export function keepLyrics(
  staves: readonly Staff[],
  work: () => void,
  words: Words = new Map(),
): void {
  const before = new Map(
    staves.map((staff) => [
      staff,
      (staff.lyrics ?? []).map(
        (each): Kept => ({
          verse: each,
          bar: staff.bars[each.startBar],
          beats: sungIn(staff, each.voice, each.startBar),
        }),
      ),
    ]),
  );
  work();
  for (const [staff, kept] of before) {
    const arrived = staff.bars.flatMap((bar) =>
      bar.voices.flatMap((voice, index) =>
        voice.beats
          .filter((beat) => words.get(beat)?.some(Boolean))
          .map((beat) => ({ bar: staff.bars.indexOf(bar), voice: index, words: words.get(beat) })),
      ),
    );
    if (!kept.length && !arrived.length) continue;
    const verses: Lyrics[] = [];
    const ranks = new Map<number, number>();
    const first = (voice: number, rank: number) =>
      arrived.find((each) => each.voice === voice && each.words?.[rank])?.bar;
    for (const each of kept) {
      const { voice } = each.verse;
      const rank = ranks.get(voice) ?? 0;
      ranks.set(voice, rank + 1);
      const at = each.bar ? staff.bars.indexOf(each.bar) : -1;
      const start = at < 0 ? Math.min(each.verse.startBar, staff.bars.length - 1) : at;
      verses.push(rewrite(staff, each, rank, Math.min(start, first(voice, rank) ?? start), words));
    }
    for (const voice of new Set(arrived.map((each) => each.voice))) {
      const most = Math.max(
        ...arrived.filter((each) => each.voice === voice).map((each) => each.words?.length ?? 0),
      );
      for (let rank = ranks.get(voice) ?? 0; rank < most; rank++) {
        const start = first(voice, rank) ?? 0;
        const empty: Kept = { verse: verse(voice, start), bar: undefined, beats: [] };
        verses.push(rewrite(staff, empty, rank, start, words));
      }
    }
    staff.lyrics = verses;
  }
}

function rewrite(staff: Staff, kept: Kept, rank: number, start: number, words: Words): Lyrics {
  const { verse: old, beats: before } = kept;
  const beats = sungIn(staff, old.voice, start);
  const made = verse(old.voice, start);
  if (beats.length === before.length && beats.every((beat, i) => beat === before[i])) {
    // Con sus comentarios y espacios, como se escribió.
    made.text = old.text;
    return made;
  }
  const own = new Map(before.map((beat, i) => [beat, i]));
  const last = beats.findLastIndex((beat) => own.has(beat));
  /** Las que todavía no tenían nota: esperan a las próximas del final. */
  let waiting = before.length;
  const put = (at: number, text: string, connector: LyricsConnector) => {
    if (text || connector) made.setSyllable(at, text, connector);
  };
  beats.forEach((beat, i) => {
    const index = own.get(beat) ?? (i > last && !words.has(beat) ? waiting++ : undefined);
    if (index !== undefined) {
      put(i, old.getSyllable(index), old.getConnector(index));
      return;
    }
    const word = words.get(beat)?.[rank] ?? '';
    const joined = word.endsWith('-');
    put(
      i,
      joined ? word.slice(0, -1) : word,
      joined ? LyricsConnector.Hyphen : LyricsConnector.None,
    );
  });
  for (let i = beats.length; waiting < old.syllableCount; i++, waiting++)
    put(i, old.getSyllable(waiting), old.getConnector(waiting));
  return made;
}
