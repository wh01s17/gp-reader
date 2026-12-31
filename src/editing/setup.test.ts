import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import type { EditContext } from '../engine/editable';
import { toGp } from '../engine/saveGp';
import { applyNotation } from '../engine/scoreView';
import { retune, writtenTuning } from '../engine/tuning';
import type { ScoreCommand } from './commands';
import { setCapo, setName, setProgram, setTuning } from './setup';

const settings = new alphaTab.Settings();
const STANDARD = [64, 59, 55, 50, 45, 40];
const DROP_D = [64, 59, 55, 50, 45, 38];

const load = (data: string | Uint8Array): EditContext => ({
  score: alphaTab.importer.ScoreLoader.loadScoreFromBytes(
    typeof data === 'string' ? new TextEncoder().encode(data) : data,
    settings,
  ),
  settings,
});
const read = (music = ':4 (0.6 2.5 2.4) 5.3{h} 7.3 0.1 | 3.6 0.6 12.1{tr 13} r') =>
  load(`\\track "Guitarra" \\staff {score tabs} \\instrument 25 ${music}`);
const reopened = ({ score }: EditContext) => load(toGp(score, settings));
const trackOf = ({ score }: EditContext) => {
  const [track] = score.tracks;
  if (!track) throw new Error('Sin pista');
  return track;
};
const barOf = (context: EditContext) => {
  const bar = trackOf(context).staves[0]?.bars[0];
  if (!bar) throw new Error('Sin compás');
  return bar;
};
const notesOf = (context: EditContext) =>
  trackOf(context).staves.flatMap((staff) =>
    staff.bars.flatMap((bar) => bar.voices.flatMap((v) => v.beats.flatMap((beat) => beat.notes))),
  );
const sounds = (context: EditContext) => notesOf(context).map((note) => note.realValue);
const places = (context: EditContext) => notesOf(context).map((n) => `${n.string}:${n.fret}`);
const json = ({ score }: EditContext) => alphaTab.model.JsonConverter.scoreToJson(score);

/** Hace, deshace y rehace: cada vez todo queda igual. */
function run(context: EditContext, command: ScoreCommand | null) {
  const before = json(context);
  expect(command?.execute(context)).toBe(true);
  const after = json(context);
  command?.undo(context);
  expect(json(context)).toBe(before);
  command?.execute(context);
  expect(json(context)).toBe(after);
}

test('another tuning keeps the frets or keeps the sound, also in the file', () => {
  const frets = read();
  const [wasPlaces, wasSounds] = [places(frets), sounds(frets)];
  run(frets, setTuning(barOf(frets), DROP_D, 'frets'));
  expect(places(frets)).toEqual(wasPlaces);
  expect(sounds(frets)[0]).toBe((wasSounds[0] ?? 0) - 2);

  const sound = read();
  run(sound, setTuning(barOf(sound), DROP_D, 'sound'));
  expect(sounds(sound)).toEqual(wasSounds);
  expect(places(sound)[0]).toBe('1:2');
  for (const each of [frets, sound]) {
    const again = reopened(each);
    expect(trackOf(again).staves[0]?.tuning).toEqual(DROP_D);
    expect(sounds(again)).toEqual(sounds(each));
    expect(places(again)).toEqual(places(each));
  }
  expect(setTuning(barOf(sound), DROP_D, 'sound')).toBeNull();
});

test('a seventh string is added without moving the hand', () => {
  const context = read();
  const before = sounds(context);
  const frets = notesOf(context).map((note) => note.fret);
  run(context, setTuning(barOf(context), [...STANDARD, 35], 'frets'));
  expect(sounds(context)).toEqual(before);
  expect(notesOf(context).map((note) => note.fret)).toEqual(frets);
  run(context, setTuning(barOf(context), STANDARD, 'frets'));
  expect(sounds(context)).toEqual(before);
});

test('what no string reaches changes octave and is never lost', () => {
  const context = read(':4 0.6 (0.6 0.5 0.4 0.3 0.2 0.1) r r');
  const before = sounds(context);
  run(
    context,
    setTuning(
      barOf(context),
      STANDARD.map((midi) => midi + 2),
      'sound',
    ),
  );
  const after = sounds(context);
  expect(after).toHaveLength(before.length);
  expect(after[0]).toBe(52);
});

test('the capo raises what is written, or moves the frets under the same sound', () => {
  const context = read(':4 5.3 7.3 5.2{tr 7} 8.1');
  const before = sounds(context);
  run(context, setCapo(barOf(context), 2, 'frets'));
  expect(sounds(context)).toEqual(before.map((midi) => midi + 2));
  expect(notesOf(context)[2]?.trillFret).toBe(7);
  run(context, setCapo(barOf(context), 0, 'frets'));
  run(context, setCapo(barOf(context), 3, 'sound'));
  expect(sounds(context)).toEqual(before);
  expect(notesOf(context).map((note) => note.fret)).toEqual([2, 4, 2, 5]);
  const again = reopened(context);
  expect(trackOf(again).staves[0]?.capo).toBe(3);
  expect(sounds(again)).toEqual(before);
});

test('a piano that becomes a guitar gets strings and a tab, and gives them back', () => {
  const context = load('\\track "Piano" \\staff {score} \\instrument 0 c4.4 (e4 g4 c5) c2 r');
  applyNotation(context.score, 'both');
  const before = sounds(context);
  const command = setProgram(barOf(context), 25);
  run(context, command);
  applyNotation(context.score, 'both');
  const [staff] = trackOf(context).staves;
  expect(staff?.tuning).toEqual(STANDARD);
  expect(staff?.showTablature).toBe(true);
  // Do2 queda bajo la sexta cuerda: sube una octava.
  expect(sounds(context)).toEqual([...before.slice(0, -1), (before.at(-1) ?? 0) + 12]);
  command?.undo(context);
  applyNotation(context.score, 'both');
  expect([staff?.isStringed, staff?.showTablature, staff?.showStandardNotation]).toEqual([
    false,
    false,
    true,
  ]);
  expect(sounds(context)).toEqual(before);
});

test('the instrument and the name stay in the file', () => {
  const context = read();
  run(context, setProgram(barOf(context), 30));
  run(context, setName(barOf(context), '  Solo  '));
  expect(setName(barOf(context), ' ')).toBeNull();
  const track = trackOf(reopened(context));
  expect([track.name, track.playbackInfo.program]).toEqual(['Solo', 30]);
});

test('the practice tuning is left aside, and does not come back with an undo', () => {
  const context = read();
  const command = setTuning(barOf(context), DROP_D, 'frets');
  const [staff] = trackOf(context).staves;
  if (!staff) throw new Error('Sin pentagrama');
  retune(
    trackOf(context),
    STANDARD.map((midi) => midi - 1),
  );
  command?.execute(context);
  expect(staff.tuning).toEqual(DROP_D);
  retune(
    trackOf(context),
    DROP_D.map((midi) => midi - 1),
  );
  expect(writtenTuning(staff)).toEqual(DROP_D);
  command?.undo(context);
  expect([staff.tuning, writtenTuning(staff)]).toEqual([STANDARD, STANDARD]);
});
