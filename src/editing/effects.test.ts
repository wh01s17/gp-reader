import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { EFFECT_GROUPS, EFFECTS, type EffectId } from '../domain/effects';
import type { EditContext } from '../engine/editable';
import { toGp } from '../engine/saveGp';
import { writeFret } from './commands';
import { effectsAt, setDynamic, toggleEffect } from './effects';

const settings = new alphaTab.Settings();
const IDS = Object.keys(EFFECTS) as EffectId[];
const HEAD = '\\tempo 100\n.\n\\track "Guitarra" \\staff {score tabs} \\instrument 29\n';
const SONG = `:4 5.3 7.3 (5.2 7.3) r | :8 5.3{h} 7.3{sl} 9.3 7.4{pm v} 5.5{lr} 3.5 12.1{nh} -.1`;

function read(data: string | Uint8Array): EditContext {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  return { score: alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, settings), settings };
}
const json = ({ score }: EditContext) => alphaTab.model.JsonConverter.scoreToJson(score);
const beatsOf = ({ score }: EditContext) =>
  (score.tracks[0]?.staves[0]?.bars ?? []).flatMap((bar) => bar.voices[0]?.beats ?? []);
const beatAt = (context: EditContext, index: number) => {
  const beat = beatsOf(context)[index];
  if (!beat) throw new Error('Sin tiempo');
  return beat;
};
const at = (context: EditContext, index: number) => {
  const beat = beatAt(context, index);
  return effectsAt(beat, beat.notes[0]).on;
};
function toggle(context: EditContext, index: number, id: EffectId) {
  const beat = beatAt(context, index);
  return toggleEffect(beat, beat.notes[0], id)?.execute(context) ?? false;
}

test('every effect undone leaves the document as it was, and redone gives the same', () => {
  const context = read(HEAD + SONG);
  const before = json(context);
  let tried = 0;
  beatsOf(context).forEach((beat, index) => {
    for (const id of IDS)
      for (const note of [beat.notes[0], undefined]) {
        const command = toggleEffect(beat, note, id);
        if (!command?.execute(context)) continue;
        tried++;
        const where = `${command.label}, tiempo ${index + 1}`;
        const after = json(context);
        expect(after, where).not.toBe(before);
        command.undo(context);
        expect(json(context), where).toBe(before);
        command.execute(context);
        expect(json(context), where).toBe(after);
        command.undo(context);
        expect(json(context), where).toBe(before);
      }
  });
  expect(tried).toBeGreaterThan(200);
});

test('every effect is still there after saving and opening the file', () => {
  for (const id of IDS) {
    const context = read(`${HEAD}:4 5.3 7.3 5.3 7.3`);
    expect(toggle(context, 0, id), id).toBe(true);
    expect(at(context, 0), id).toEqual([id]);
    const saved = read(toGp(context.score, settings));
    expect(at(saved, 0), id).toEqual([id]);
    expect(at(saved, 1), id).toEqual([]);
  }
});

test('putting an effect twice takes it away and leaves nothing behind', () => {
  for (const id of IDS) {
    const context = read(`${HEAD}:4 5.3 7.3 5.3 7.3`);
    const before = json(context);
    toggle(context, 0, id);
    toggle(context, 0, id);
    expect(json(context), id).toBe(before);
  }
});

test('effects that exclude each other are swapped', () => {
  const context = read(`${HEAD}:4 5.3 7.3 5.3 7.3`);
  const swaps: EffectId[][] = [
    ['hammer', 'slide', 'shift', 'outDown', 'outUp', 'hammer'],
    ['inBelow', 'inAbove'],
    ['vibrato', 'wideVibrato'],
    ['accent', 'heavyAccent', 'tenuto'],
    ['natural', 'artificial', 'pinch'],
    ['brushDown', 'brushUp'],
  ];
  for (const ids of swaps) {
    for (const id of ids) {
      expect(toggle(context, 0, id)).toBe(true);
      expect(at(context, 0)).toEqual([id]);
    }
    const last = ids.at(-1);
    if (last) toggle(context, 0, last);
  }
});

test('without a note under the cursor the whole chord takes it', () => {
  const context = read(`${HEAD}:4 (5.2 7.3 7.4) r r r`);
  const beat = beatAt(context, 0);
  toggleEffect(beat, beat.notes[0], 'palmMute')?.execute(context);
  expect(effectsAt(beat, undefined).on).toEqual([]);
  toggleEffect(beat, undefined, 'palmMute')?.execute(context);
  expect(beat.notes.every((note) => note.isPalmMute)).toBe(true);
  expect(toggleEffect(beatAt(context, 1), undefined, 'palmMute')).toBeNull();
});

test('only offers what the note admits', () => {
  const guitar = read(`${HEAD}:4 6.3 r r r`);
  expect(effectsAt(beatAt(guitar, 0), undefined).available).not.toContain('natural');
  expect(effectsAt(beatAt(guitar, 1), undefined).available).toEqual([]);
  const piano = read('\\track "Piano" \\staff {score} \\tuning piano \\instrument 0\n:4 c4 r r r');
  const { available } = effectsAt(beatAt(piano, 0), undefined);
  expect(available).toContain('staccato');
  expect(available).not.toContain('hammer');
});

test('a natural harmonic follows the fret, or goes away', () => {
  const context = read(`${HEAD}:4 12.3 r r r`);
  toggle(context, 0, 'natural');
  const beat = beatAt(context, 0);
  const write = (fret: number) =>
    writeFret(beat.voice, 0, 3, fret, { duration: 4, dots: 0, triplet: false }).execute(context);
  write(7);
  expect([at(context, 0), beat.notes[0]?.harmonicValue]).toEqual([['natural'], 7]);
  write(6);
  expect([at(context, 0), beat.notes[0]?.harmonicValue]).toEqual([[], 0]);
});

test('a dynamic lasts until the next change, and survives saving', () => {
  const context = read(`${HEAD}:4 5.3{dy f} 5.3 5.3 5.3 | 5.3 5.3 5.3{dy p} 5.3`);
  const before = json(context);
  const command = setDynamic(beatAt(context, 1), 1);
  command?.execute(context);
  const levels = (each: EditContext) => beatsOf(each).map(({ dynamics }) => dynamics as number);
  expect(levels(context)).toEqual([5, 1, 1, 1, 1, 1, 2, 2]);
  expect(levels(read(toGp(context.score, settings)))).toEqual([5, 1, 1, 1, 1, 1, 2, 2]);
  expect(setDynamic(beatAt(context, 1), 1)).toBeNull();
  command?.undo(context);
  expect(json(context)).toBe(before);
});

test('every effect has its place in the panel', () => {
  expect(EFFECT_GROUPS.flatMap(({ effects }) => effects).toSorted()).toEqual(IDS.toSorted());
});
