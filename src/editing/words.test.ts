import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import type { EditContext } from '../engine/editable';
import { toGp } from '../engine/saveGp';
import { marksOf, setSection } from './barMarks';
import { insertBar, removeBar } from './bars';
import { copyBeats, pasteBeats } from './beatClip';
import { clearBars, copyBars, pasteBars } from './clipboard';
import type { ScoreCommand } from './commands';
import { setText, setVerse, versesOf } from './words';

const settings = new alphaTab.Settings();
const load = (bytes: Uint8Array): EditContext => ({
  score: alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, settings),
  settings,
});
const read = (tex: string) => load(new TextEncoder().encode(`\\title "U" .\n${tex}`));
const json = ({ score }: EditContext) => alphaTab.model.JsonConverter.scoreToJson(score);
const staffOf = ({ score }: EditContext) => {
  const staff = score.tracks[0]?.staves[0];
  if (!staff) throw new Error('Sin pentagrama');
  return staff;
};
const barAt = (context: EditContext, index: number) => {
  const bar = staffOf(context).bars[index];
  if (!bar) throw new Error('Sin compás');
  return bar;
};
/** Lo que se canta en cada tiempo. */
const sung = (context: EditContext) =>
  staffOf(context)
    .bars.map((bar) =>
      (bar.voices[0]?.beats ?? []).map((beat) => beat.lyrics?.join('/') ?? '.').join(' '),
    )
    .join(' | ');

function run(context: EditContext, command: ScoreCommand | null | undefined): void {
  const [before, words] = [json(context), sung(context)];
  expect(command?.execute(context)).toBe(true);
  const [after, now] = [json(context), sung(context)];
  command?.undo(context);
  expect([json(context), sung(context)]).toEqual([before, words]);
  command?.execute(context);
  expect([json(context), sung(context)]).toEqual([after, now]);
  // Y así vuelve del archivo.
  expect(sung(load(toGp(context.score, settings)))).toBe(now);
}

const SONG = `\\track "Voz" \\staff {score tabs} \\lyrics 1 "uno dos tres cua-tro cin-co" \\lyrics 1 "a b c d"
:2 r.2 5.3 | 5.3 5.3 | 5.3 5.3 | r.1`;

test('the words stay on their notes when bars come and go', () => {
  const context = read(SONG);
  expect(sung(context)).toBe('. . | uno/a dos/b | tres/c cua-/d | .');
  run(context, insertBar(barAt(context, 0), 0));
  run(context, insertBar(barAt(context, 3), 3));
  expect(sung(context)).toBe('. | . . | uno/a dos/b | . | tres/c cua-/d | .');
  run(context, removeBar(barAt(context, 2)));
  expect(sung(context)).toBe('. | . . | . | tres/c cua-/d | .');
});

test('words are copied with their notes, and what waited for a note still waits', () => {
  const context = read(SONG);
  const { score } = context;
  const clip = copyBars(context, { start: 1, end: 1 }, score.tracks[0] ?? null);
  run(context, pasteBars(barAt(context, 3), clip, false));
  expect(sung(context)).toBe('. . | uno/a dos/b | tres/c cua-/d | uno/a dos/b');
  run(context, pasteBars(barAt(context, 1), clip, true));
  expect(sung(context)).toBe('. . | uno/a dos/b | uno/a dos/b | tres/c cua-/d | uno/a dos/b');
  run(context, clearBars(barAt(context, 2), { start: 2, end: 2 }, false));
  expect(sung(context)).toBe('. . | uno/a dos/b | . | tres/c cua-/d | uno/a dos/b');
  // Las que esperaban nota caen en la próxima que se agregue al final.
  const [first] = barAt(context, 0).voices;
  const plain =
    first &&
    copyBeats(context, staffOf(context), 0, {
      from: { bar: 0, beat: 1 },
      to: { bar: 0, beat: 1 },
    });
  const [last] = barAt(context, 4).voices;
  if (!plain || !last) throw new Error('Sin copia');
  run(context, pasteBeats(last, 0, plain, false)?.command);
  expect(sung(context)).toBe('. . | uno/a dos/b | . | tres/c cua-/d | . dos/b');
  expect(versesOf(staffOf(context), 0)[0]?.text).toContain('tro cin-co');
});

test('words reach a song that had none', () => {
  const context = read(SONG);
  const clip = copyBars(context, { start: 2, end: 2 }, context.score.tracks[0] ?? null);
  const other = read('\\track "Otra" \\staff {tabs} 5.3.1 | 5.3.1');
  run(other, pasteBars(barAt(other, 1), clip, false));
  expect(sung(other)).toBe('. | tres/c cua-/d');
});

test('a verse is written whole, from the bar chosen, and leaves when emptied', () => {
  const context = read('\\track "Voz" \\staff {tabs} :2 5.3 5.3 | 5.3 5.3');
  const near = barAt(context, 1);
  run(context, setVerse(near, 0, 0, { text: 'can-ción', startBar: 1 }));
  expect(sung(context)).toBe('. . | can- ción');
  run(context, setVerse(near, 0, 1, { text: 'o tra', startBar: 0 }));
  expect(sung(context)).toBe('/o /tra | can- ción');
  expect(setVerse(near, 0, 0, { text: 'can-ción ', startBar: 1 })).toBeNull();
  run(context, setVerse(near, 0, 1, { text: '', startBar: 0 }));
  run(context, setVerse(near, 0, 0, { text: '', startBar: 0 }));
  expect(staffOf(context).lyrics).toBeNull();
});

test('texts and sections are written, kept in the file and removed', () => {
  const context = read('\\track "G" \\staff {tabs} \\section "A" "Intro" :2 5.3 5.3 | 5.3 5.3');
  const beat = barAt(context, 1).voices[0]?.beats[1];
  run(context, setText(beat, ' rit. '));
  expect(beat?.text).toBe('rit.');
  expect(setText(beat, 'rit.')).toBeNull();
  run(context, setText(beat, ''));
  run(context, setSection(barAt(context, 1), 'Coro'));
  run(context, setSection(barAt(context, 0), 'Entrada'));
  const again = load(toGp(context.score, settings));
  expect([0, 1].map((index) => marksOf(barAt(again, index)).section)).toEqual(['Entrada', 'Coro']);
  expect(again.score.masterBars[0]?.section?.marker).toBe('A');
  run(context, setSection(barAt(context, 0), ''));
  expect(context.score.masterBars[0]?.section).toBeNull();
});
