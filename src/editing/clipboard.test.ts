import { existsSync, readdirSync, readFileSync } from 'node:fs';
import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import type { EditContext } from '../engine/editable';
import { toGp } from '../engine/saveGp';
import { insertBar } from './bars';
import { type Clip, canPaste, clearBars, copyBars, pasteBars } from './clipboard';
import type { ScoreCommand } from './commands';

const settings = new alphaTab.Settings();
const { JsonConverter } = alphaTab.model;
const load = (bytes: Uint8Array): EditContext => ({
  score: alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, settings),
  settings,
});
const read = (tex: string) => load(new TextEncoder().encode(`\\title "U" .\n${tex}`));
const json = ({ score }: EditContext) => JsonConverter.scoreToJson(score);
const barAt = ({ score }: EditContext, index: number, track = 0, staff = 0) => {
  const bar = score.tracks[track]?.staves[staff]?.bars[index];
  if (!bar) throw new Error('Sin compás');
  return bar;
};

/** Todo lo de un compás menos los números internos. */
const VARYING = /"(id|\w*NoteId)":-?\d+,?/gi;
function content(context: EditContext, index: number, track = 0, staff = 0): string {
  const bar = barAt(context, index, track, staff);
  const clip = copyBars(context, { start: index, end: index }, bar.staff.track);
  const [only] = clip.score.tracks[0]?.staves[staff]?.bars ?? [];
  if (!only) throw new Error('Sin copia');
  const whole = JSON.parse(JsonConverter.scoreToJson(clip.score));
  return JSON.stringify(whole.tracks[0].staves[staff].bars[0].voices).replace(VARYING, '');
}
const pitches = (context: EditContext, index: number, track = 0, staff = 0) =>
  barAt(context, index, track, staff)
    .voices.flatMap((voice) => voice.beats)
    .map((beat) => beat.notes.map((note) => note.realValue).join('+') || 'r');
const frets = (context: EditContext, index: number, track = 0) =>
  barAt(context, index, track).voices[0]?.beats.map((beat) =>
    beat.notes.map((note) => `${note.isTieDestination ? '=' : ''}${note.fret}`).join('+'),
  );

function thereAndBack(context: EditContext, command: ScoreCommand | null): void {
  const before = json(context);
  expect(command?.execute(context)).toBe(true);
  const after = json(context);
  command?.undo(context);
  expect(json(context)).toBe(before);
  command?.execute(context);
  expect(json(context)).toBe(after);
}

const RICH = `\\track "Guitarra" \\staff {score tabs} \\instrument 25
:8 5.3{h} 7.3 5.4{sl} 7.4 r 5.5{lr v} (0.6{pm} 2.5{ac}).4{dy ff txt "Hola"} |
:4 7.3{b (0 4 4 0)} {tu 3} 5.3 {tu 3} 7.3 {tu 3} 12.2{nh} r 5.3{tr 7} | 3.3{gr} 5.3 -.3 r {fermata medium} 1.1{x} |
5.3 r r r | r.1 | 8.1.1`;

test('bars are pasted with everything they had, over what was there', () => {
  const context = read(RICH);
  const originals = [0, 1, 2].map((index) => content(context, index));
  const clip = copyBars(context, { start: 0, end: 2 }, context.score.tracks[0] ?? null);
  expect([clip.count, clip.name]).toEqual([3, 'Guitarra']);
  thereAndBack(context, pasteBars(barAt(context, 3), clip, false));
  expect(context.score.masterBars).toHaveLength(6);
  expect([3, 4, 5].map((index) => content(context, index))).toEqual(originals);
  expect([0, 1, 2].map((index) => content(context, index))).toEqual(originals);
  // Y así vuelven del archivo.
  const again = load(toGp(context.score, settings));
  expect([3, 4, 5].map((index) => content(again, index))).toEqual(
    [0, 1, 2].map((index) => content(again, index)),
  );
});

test('the same copy can be pasted again and again, and is not the original', () => {
  const context = read(RICH);
  const { score } = context;
  const clip = copyBars(context, { start: 0, end: 0 }, score.tracks[0] ?? null);
  const original = content(context, 0);
  // Lo copiado queda como estaba aunque la canción cambie.
  clearBars(barAt(context, 0), { start: 0, end: 0 }, false).execute(context);
  for (const index of [1, 3, 4])
    thereAndBack(context, pasteBars(barAt(context, index), clip, false));
  for (const index of [1, 3, 4]) expect(content(context, index)).toBe(original);
  const beats = score.tracks.flatMap((track) =>
    track.staves.flatMap((staff) =>
      staff.bars.flatMap((bar) => bar.voices.flatMap((voice) => voice.beats)),
    ),
  );
  const ids = [...beats.map((beat) => beat.id)];
  expect(new Set(ids).size).toBe(ids.length);
  const notes = beats.flatMap((beat) => beat.notes.map((note) => note.id));
  expect(new Set(notes).size).toBe(notes.length);
});

test('past the end the song grows, and new bars keep the meter of the copy', () => {
  const context = read(
    '\\track "A" \\staff {tabs} \\ts 3 4 :4 5.3 7.3 8.3 | \\ts 4 4 5.3 5.3 5.3 5.3 | r.1\n\\track "B" \\staff {tabs} \\tuning g2 d2 a1 e1 \\ts 3 4 :4 1.1 1.1 1.1 | \\ts 4 4 r.1 | r.1',
  );
  const { score } = context;
  const clip = copyBars(context, { start: 0, end: 1 }, score.tracks[0] ?? null);
  thereAndBack(context, pasteBars(barAt(context, 2), clip, false));
  expect(score.masterBars).toHaveLength(4);
  expect(score.tracks.map((track) => track.staves[0]?.bars.length)).toEqual([4, 4]);
  thereAndBack(context, pasteBars(barAt(context, 2), clip, true));
  expect(score.masterBars.map((bar) => bar.timeSignatureNumerator)).toEqual([3, 4, 3, 4, 4, 4]);
  expect(frets(context, 2)).toEqual(['5', '7', '8']);
  expect(frets(context, 2, 1)).toEqual(['']);
});

test('a tie from outside is not kept, one inside is, and what follows is not dragged', () => {
  const context = read('\\track "A" \\staff {tabs} :2 5.3 7.3 | -.3 9.3 | -.3 r | 1.3 2.3 | -.3 r');
  const [track = null] = context.score.tracks;
  const clip = copyBars(context, { start: 1, end: 2 }, track);
  thereAndBack(context, pasteBars(barAt(context, 2), clip, false));
  expect([0, 1, 2, 3, 4].map((index) => frets(context, index)?.join(' '))).toEqual([
    '5 7',
    '=7 9',
    '7 9',
    '=9 ',
    '2 ',
  ]);
});

test('all the instruments are copied at once, and drums only go to drums', () => {
  const context = read(`\\track "Guitarra" \\staff {tabs} :1 5.3 | r
\\track "Batería" \\instrument percussion :4 36 38 36 38 | r.1
\\track "Piano" \\staff {score} \\instrument 0 :1 c5 | r
\\staff {score} \\clef f4 c3 | r`);
  const { score } = context;
  const all = copyBars(context, { start: 0, end: 0 }, null);
  thereAndBack(context, pasteBars(barAt(context, 1), all, false));
  for (const [track, staves] of [1, 1, 2].entries())
    for (let staff = 0; staff < staves; staff++)
      expect(content(context, 1, track, staff)).toBe(content(context, 0, track, staff));
  const drums = copyBars(context, { start: 0, end: 0 }, score.tracks[1] ?? null);
  expect(canPaste(drums, barAt(context, 1, 0))).toBe(false);
  expect(pasteBars(barAt(context, 1, 0), drums, false)).toBeNull();
  expect(canPaste(drums, barAt(context, 1, 1))).toBe(true);
  thereAndBack(context, clearBars(barAt(context, 1), { start: 1, end: 1 }, true));
  expect(score.tracks.map((_, track) => pitches(context, 1, track))).toEqual([['r'], ['r'], ['r']]);
});

test('drums sound the same in a kit with another order', () => {
  const tex = '\\track "B" \\instrument percussion :4 36 38 42 49 | r.1';
  const hits = (context: EditContext, index: number) =>
    barAt(context, index).voices[0]?.beats.map(
      (beat) => beat.notes[0]?.getPercussionArticulation()?.outputMidiNumber,
    );
  const from = load(toGp(read(tex).score, settings));
  const wanted = hits(from, 0);
  expect(wanted).toEqual([36, 38, 42, 49]);
  const reversed = load(toGp(read(tex).score, settings));
  const [track] = reversed.score.tracks;
  if (!track) throw new Error('Sin batería');
  const kit = [...track.percussionArticulations];
  track.percussionArticulations = [...kit].reverse().slice(0, -1);
  const written = read('\\track "B" \\instrument percussion r.1 | r.1');
  expect(written.score.tracks[0]?.percussionArticulations).toHaveLength(0);
  for (const to of [reversed, written]) {
    const clip = copyBars(from, { start: 0, end: 0 }, from.score.tracks[0] ?? null);
    thereAndBack(to, pasteBars(barAt(to, 1), clip, false));
    expect(hits(to, 1)).toEqual(wanted);
    expect(hits(load(toGp(to.score, settings)), 1)).toEqual(wanted);
  }
});

test('another instrument gets the same pitches, or an octave where they fit', () => {
  const context =
    read(`\\track "Guitarra" \\staff {tabs} :4 (3.6 2.5) 0.3 12.1 5.3{tr 7} | r.1 | r.1
\\track "Caída" \\staff {tabs} \\tuning e4 b3 g3 d3 a2 d2 \\instrument 25 :1 r | r | r
\\track "Bajo" \\staff {tabs} \\instrument 33 \\tuning g2 d2 a1 e1 :4 3.4 0.3 2.3 r | r.1 | r.1
\\track "Piano" \\staff {score} \\instrument 0 r.1 | r.1 | r.1
\\staff {score} \\clef f4 r.1 | r.1 | r.1`);
  const { score } = context;
  const copy = (track: number): Clip =>
    copyBars(context, { start: 0, end: 0 }, score.tracks[track] ?? null);
  const guitar = pitches(context, 0);
  expect(guitar).toEqual(['43+47', '55', '76', '60']);
  thereAndBack(context, pasteBars(barAt(context, 1, 1), copy(0), false));
  expect(pitches(context, 1, 1)).toEqual(guitar);
  thereAndBack(context, pasteBars(barAt(context, 1, 3, 1), copy(0), false));
  expect(pitches(context, 1, 3, 1)).toEqual(guitar);
  const trill = barAt(context, 1, 3, 1).voices[0]?.beats[3]?.notes[0];
  expect(trill?.trillValue).toBe(62);
  // El bajo baja de lo que alcanza la guitarra: sube una octava.
  thereAndBack(context, pasteBars(barAt(context, 1, 0), copy(2), false));
  const bass = pitches(context, 0, 2);
  expect(bass).toEqual(['31', '33', '35', 'r']);
  expect(pitches(context, 1, 0)).toEqual(['43', '45', '47', 'r']);
  const again = load(toGp(score, settings));
  expect(pitches(again, 1, 0)).toEqual(['43', '45', '47', 'r']);
});

test('a repeated bar is copied with the notes that sound', () => {
  const context = read('\\track "A" \\staff {tabs} :1 5.3 | \\simile simple r | r | r');
  expect(barAt(context, 1).simileMark).not.toBe(alphaTab.model.SimileMark.None);
  const clip = copyBars(context, { start: 1, end: 1 }, context.score.tracks[0] ?? null);
  pasteBars(barAt(context, 3), clip, false)?.execute(context);
  expect([frets(context, 3), barAt(context, 3).simileMark]).toEqual([['5'], 0]);
});

test('bars go from one song to another', () => {
  const from = read(RICH);
  const to = read('\\track "Otra" \\staff {tabs} r.1 | r.1');
  const clip = copyBars(from, { start: 0, end: 1 }, from.score.tracks[0] ?? null);
  thereAndBack(to, pasteBars(barAt(to, 0), clip, false));
  expect([0, 1].map((i) => content(to, i))).toEqual([0, 1].map((i) => content(from, i)));
  insertBar(barAt(to, 0), 0).execute(to);
  expect(content(to, 1)).toBe(content(from, 0));
});

const LONG = 'test-corpus/guitarpro5/canon.gp5';
test.runIf(process.env.CORPUS && existsSync(LONG))(
  'a long song is copied and pasted in time',
  () => {
    const context = load(new Uint8Array(readFileSync(LONG)));
    const start = performance.now();
    const clip = copyBars(context, { start: 20, end: 27 }, context.score.tracks[0] ?? null);
    const copied = performance.now();
    pasteBars(barAt(context, 40), clip, false)?.execute(context);
    expect(copied - start, 'ms al copiar').toBeLessThan(150);
    expect(performance.now() - copied, 'ms al pegar').toBeLessThan(400);
  },
);

/** En cada archivo, los dos compases del medio de una pista, y después los de todas, en compases nuevos. */
test.runIf(process.env.CORPUS)(
  'bars of every file of the corpus are pasted the same and can be undone',
  () => {
    const failed: string[] = [];
    let tried = 0;
    for (const folder of readdirSync('test-corpus').filter((name) => name !== 'corrupt'))
      for (const name of readdirSync(`test-corpus/${folder}`)) {
        const context = load(new Uint8Array(readFileSync(`test-corpus/${folder}/${name}`)));
        const { tracks, masterBars } = context.score;
        const middle = masterBars.length >> 1;
        const range = { start: middle, end: Math.min(middle + 1, masterBars.length - 1) };
        const before = json(context);
        for (const all of [false, true]) {
          const where = `${folder}/${name}${all ? ' (todas)' : ''}`;
          try {
            const wanted = content(context, middle);
            const clip = copyBars(context, range, all ? null : (tracks[0] ?? null));
            const command = pasteBars(barAt(context, 0), clip, all);
            if (!command?.execute(context)) continue;
            tried++;
            if (content(context, 0) !== wanted) failed.push(`${where}: no quedó igual`);
            command.undo(context);
            if (json(context) !== before) failed.push(`${where}: no se deshizo`);
          } catch (error) {
            failed.push(`${where}: ${error}`);
          }
        }
      }
    expect(tried).toBeGreaterThan(300);
    expect(failed).toEqual([]);
  },
  300_000,
);
