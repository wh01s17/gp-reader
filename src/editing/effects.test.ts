import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { bendCurve } from '../domain/bend';
import { EFFECT_GROUPS, EFFECTS, type EffectId, isGraceEffect } from '../domain/effects';
import type { EditContext } from '../engine/editable';
import { wrongBars } from '../engine/fill';
import { toGp } from '../engine/saveGp';
import { retune } from '../engine/tuning';
import { insertBeat, moveToString, removeBeat, removeNote, writeFret } from './commands';
import { bendAt, effectsAt, setBend, setDynamic, toggleEffect } from './effects';
import { respell, semitone } from './staffNotes';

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
  return effectsAt([beat], beat.notes[0]).on;
};
function toggle(context: EditContext, index: number, id: EffectId) {
  const beat = beatAt(context, index);
  return toggleEffect([beat], beat.notes[0], id)?.execute(context) ?? false;
}

test('every effect undone leaves the document as it was, and redone gives the same', () => {
  const context = read(HEAD + SONG);
  const before = json(context);
  let tried = 0;
  beatsOf(context).forEach((beat, index) => {
    for (const id of IDS)
      for (const note of [beat.notes[0], undefined]) {
        const command = toggleEffect([beat], note, id);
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
  // Las apoyaturas son un tiempo más: tienen su propia prueba.
  for (const id of IDS.filter((each) => !isGraceEffect(each))) {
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
    ['bend', 'bendRelease', 'prebend', 'prebendRelease', 'bend'],
    ['trill', 'trillTone'],
    ['grace', 'graceOnBeat'],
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
  toggleEffect([beat], beat.notes[0], 'palmMute')?.execute(context);
  expect(effectsAt([beat], undefined).on).toEqual([]);
  toggleEffect([beat], undefined, 'palmMute')?.execute(context);
  expect(beat.notes.every((note) => note.isPalmMute)).toBe(true);
  expect(toggleEffect([beatAt(context, 1)], undefined, 'palmMute')).toBeNull();
});

test('only offers what the note admits', () => {
  const guitar = read(`${HEAD}:4 6.3 r r r`);
  expect(effectsAt([beatAt(guitar, 0)], undefined).available).not.toContain('natural');
  expect(effectsAt([beatAt(guitar, 1)], undefined).available).toEqual([]);
  const piano = read('\\track "Piano" \\staff {score} \\tuning piano \\instrument 0\n:4 c4 r r r');
  const { available } = effectsAt([beatAt(piano, 0)], undefined);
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
  expect(
    EFFECT_GROUPS.flat()
      .flatMap(({ effects }) => effects)
      .toSorted(),
  ).toEqual(IDS.toSorted());
});

const frets = (context: EditContext) =>
  beatsOf(context).map(
    (beat) => `${beat.graceType ? 'g' : ''}${beat.notes.map(({ fret }) => fret).join('+') || 'r'}`,
  );

test('a grace note goes before its beat, is saved, and does not take time from the bar', () => {
  for (const [id, type] of [
    ['grace', 2],
    ['graceOnBeat', 1],
  ] as const) {
    const context = read(`${HEAD}:4 5.3 (7.3 9.2) 1.3 7.3`);
    toggle(context, 1, id);
    toggle(context, 3, id);
    expect(frets(context)).toEqual(['5', 'g5', '7+9', 'g3', '1', '7']);
    expect(wrongBars(beatAt(context, 0).voice.bar.staff)).toEqual([]);
    // Se ve en la apoyatura y en su nota, y solo ahí.
    expect([0, 1, 2, 3, 4, 5].map((i) => at(context, i).includes(id))).toEqual([
      false,
      true,
      true,
      true,
      true,
      false,
    ]);
    const saved = read(toGp(context.score, settings));
    expect(frets(saved)).toEqual(frets(context));
    expect(beatAt(saved, 1).graceType as number).toBe(type);
  }
});

test('grace notes leave with their beat, and with their last note', () => {
  const context = read(`${HEAD}:4 5.3 7.3 5.3 7.3`);
  toggle(context, 1, 'grace');
  const before = json(context);
  const drop = removeBeat(beatAt(context, 2));
  drop.execute(context);
  expect(frets(context)).toEqual(['5', '5', '7']);
  drop.undo(context);
  expect(json(context)).toBe(before);

  const rest = insertBeat(beatAt(context, 0).voice, 2, { duration: 4, dots: 0, triplet: false });
  rest.execute(context);
  expect(frets(context)).toEqual(['5', 'r', 'g5', '7', '5', '7']);
  rest.undo(context);

  const [note] = beatAt(context, 1).notes;
  if (!note) throw new Error('Sin nota');
  removeNote(note).execute(context);
  expect(frets(context)).toEqual(['5', '7', '5', '7']);
});

test('a drawn curve is kept, saved and undone', () => {
  const context = read(`${HEAD}:4 5.3 7.3 5.3 7.3`);
  toggle(context, 0, 'bendRelease');
  const beat = beatAt(context, 0);
  const before = json(context);
  const curve = [
    { at: 3, value: 0 },
    { at: 21, value: 6 },
    { at: 36, value: 6 },
    { at: 54, value: 2 },
  ];
  const command = setBend([beat], beat.notes[0], curve);
  command?.execute(context);
  expect(bendAt([beat], beat.notes[0])).toEqual(curve);
  const saved = beatAt(read(toGp(context.score, settings)), 0);
  expect(bendAt([saved], saved.notes[0])).toEqual(curve);
  command?.undo(context);
  expect(json(context)).toBe(before);
  expect(bendAt([beat], undefined)).toEqual(bendCurve('bendRelease'));
  expect(setBend([beatAt(context, 1)], undefined, curve)).toBeNull();
});

test('a trill keeps its distance when the note changes', () => {
  const context = read(`${HEAD}:4 5.3 r r r`);
  toggle(context, 0, 'trillTone');
  const beat = beatAt(context, 0);
  const [note] = beat.notes;
  if (!note) throw new Error('Sin nota');
  const value = { duration: 4, dots: 0, triplet: false } as const;
  writeFret(beat.voice, 0, 3, 9, value).execute(context);
  expect([note.trillFret, at(context, 0)]).toEqual([11, ['trillTone']]);
  moveToString(note, 4)?.execute(context);
  expect([note.trillFret, at(context, 0)]).toEqual([16, ['trillTone']]);
  respell(note, semitone(note, 1))?.execute(context);
  expect(at(context, 0)).toEqual(['trillTone']);
  // Con otra afinación para practicar, el trino baja con su cuerda.
  retune(beat.voice.bar.staff.track, [62, 57, 53, 48, 43, 38]);
  expect(at(context, 0)).toEqual(['trillTone']);
  retune(beat.voice.bar.staff.track, null);
  expect(at(context, 0)).toEqual(['trillTone']);
});
