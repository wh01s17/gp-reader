import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import type { EditContext } from '../engine/editable';
import { toGp } from '../engine/saveGp';
import type { ScoreCommand } from './commands';
import { beatsOf } from './reading';
import { refinger } from './refinger';

const settings = new alphaTab.Settings();
const load = (bytes: Uint8Array): EditContext => ({
  score: alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, settings),
  settings,
});
const read = (tex: string) =>
  load(new TextEncoder().encode(`\\title "U" .\n\\track "G" \\staff {score tabs}\n${tex}`));
const json = ({ score }: EditContext) => alphaTab.model.JsonConverter.scoreToJson(score);
const beats = ({ score }: EditContext) => beatsOf(score.tracks[0]?.staves[0]?.bars ?? []);
/** `traste.cuerda`, como en alphaTex. */
const written = (context: EditContext) =>
  beats(context)
    .map((beat) => beat.notes.map((n) => `${n.fret}.${7 - n.string}`).join('+') || 'r')
    .join(' ');
const sounds = (context: EditContext) =>
  beats(context).map((beat) => beat.notes.map((note) => note.realValue));

function run(context: EditContext, command: ScoreCommand | null): void {
  const [before, heard] = [json(context), sounds(context)];
  expect(command?.execute(context)).toBe(true);
  const after = json(context);
  expect(sounds(context)).toEqual(heard);
  command?.undo(context);
  expect(json(context)).toBe(before);
  command?.execute(context);
  expect(json(context)).toBe(after);
  expect(written(load(toGp(context.score, settings)))).toBe(written(context));
}

test('a scale on one string goes to the hand, and near the fret asked for', () => {
  const context = read(':8 8.6 10.6 12.6 13.6 15.6 17.6 19.6 20.6');
  run(context, refinger(beats(context)));
  expect(written(context)).toBe('3.5 0.4 2.4 3.4 0.3 2.3 0.2 1.2');
  expect(refinger(beats(context))).toBeNull();
  run(context, refinger(beats(context), 7));
  const frets = beats(context).flatMap((beat) => beat.notes.map((note) => note.fret));
  expect(Math.min(...frets)).toBeGreaterThanOrEqual(7);
});

test('slurs, slides, ties and harmonics survive', () => {
  const context = read(
    ':8 12.6{h} 14.6 12.6{ss} 15.6 | :4 15.5 -.5 12.6{nh} x.6 | (13.5 14.6 17.4).2 r',
  );
  const links = () =>
    beats(context).map((beat) =>
      beat.notes.map((note) =>
        [note.hammerPullDestination, note.slideTarget, note.tieDestination]
          .map((to) => (to ? to.string === note.string : '-'))
          .join(),
      ),
    );
  const before = links();
  run(context, refinger(beats(context)));
  expect(links()).toEqual(before);
  expect(written(context)).toContain('12.6 0.6');
});

test('there is nothing to do without strings', () => {
  const piano = read('\\tuning piano \\instrument 0 c4 d4 e4 r');
  expect(refinger(beats(piano))).toBeNull();
  expect(refinger([])).toBeNull();
});
