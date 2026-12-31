import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { ENSEMBLES, partOf } from '../domain/ensembles';
import type { EditContext } from '../engine/editable';
import { dropMadeUpStrings } from '../engine/pitched';
import { toGp } from '../engine/saveGp';
import type { ScoreCommand } from './commands';
import * as commands from './commands';
import { addTrack, moveTrack, removeTrack } from './tracks';

const { JsonConverter } = alphaTab.model;
const TEX = `\\track "Guitarra" \\staff {score tabs} \\instrument 25 \\ts 3 4 \\ks D 5.3.4 7.3 8.3 | 5.3.4 7.3 8.3
\\track "Piano" \\staff {score} \\instrument 0 \\ts 3 4 \\ks D c4.4 d4 e4 | c4.4 d4 e4`;

function read(): EditContext {
  const settings = new alphaTab.Settings();
  return { score: alphaTab.importer.ScoreLoader.loadAlphaTex(TEX, settings), settings };
}
const barOf = ({ score }: EditContext, track: number) => {
  const bar = score.tracks[track]?.staves[0]?.bars[0];
  if (!bar) throw new Error('No bar');
  return bar;
};
const names = ({ score }: EditContext) => score.tracks.map((track) => track.name);
const json = ({ score }: EditContext) => JsonConverter.scoreToJson(score);

/** Hace, deshace, rehace y deshace: cada vez todo queda igual. */
function thereAndBack(context: EditContext, command: ScoreCommand | null) {
  const before = json(context);
  expect(command?.execute(context)).toBe(true);
  const after = json(context);
  command?.undo(context);
  expect(json(context)).toBe(before);
  command?.execute(context);
  expect(json(context)).toBe(after);
}

test('adds an instrument in its place, empty and in the key of the song', () => {
  const context = read();
  thereAndBack(context, addTrack(barOf(context, 0), partOf(43)));
  thereAndBack(context, addTrack(barOf(context, 0), partOf(73)));
  expect(names(context)).toEqual(
    ['Flauta', 'Piano', 'Guitarra', 'Contrabajo con arco'].sort(
      (a, b) => names(context).indexOf(a) - names(context).indexOf(b),
    ),
  );
  expect(names(context)[0]).toBe('Flauta');
  expect(names(context).at(-1)).toBe('Contrabajo con arco');
  const [flute] = context.score.tracks;
  expect(flute?.staves[0]?.bars.map((bar) => bar.keySignature)).toEqual([2, 2]);
  expect(context.score.tracks.map((track) => track.index)).toEqual([0, 1, 2, 3]);
  const channels = context.score.tracks.flatMap(({ playbackInfo }) => [
    playbackInfo.primaryChannel,
    playbackInfo.secondaryChannel,
  ]);
  expect(new Set(channels).size).toBe(8);
});

test('what is written in a new instrument is saved in the file', () => {
  const context = read();
  for (const program of [40, 40, 0, 33])
    addTrack(barOf(context, 0), partOf(program)).execute(context);
  const violin = context.score.tracks.findIndex((track) => track.name === 'Violín 2');
  const voice = barOf(context, violin).voices[0];
  if (!voice) throw new Error('No voice');
  commands.writePitch(voice, 0, 69, { duration: 4, dots: 0, triplet: false }).execute(context);
  const saved = alphaTab.importer.ScoreLoader.loadScoreFromBytes(
    toGp(context.score, context.settings),
    context.settings,
  );
  dropMadeUpStrings(saved);
  const plain = (score: alphaTab.model.Score) =>
    score.tracks.map(({ name, playbackInfo, staves }) => [
      name,
      playbackInfo.program,
      staves.map((staff) => [
        staff.displayTranspositionPitch,
        staff.tuning.join(),
        staff.bars.map((bar) => [bar.clef, bar.keySignature]),
      ]),
    ]);
  expect(plain(saved)).toEqual(plain(context.score));
  expect(saved.tracks[violin]?.staves[0]?.bars[0]?.voices[0]?.beats[0]?.notes[0]?.realValue).toBe(
    69,
  );
});

test('removes and moves an instrument with its music', () => {
  const context = read();
  thereAndBack(context, moveTrack(barOf(context, 0), 1));
  expect(names(context)).toEqual(['Piano', 'Guitarra']);
  expect(moveTrack(barOf(context, 1), 1)).toBeNull();
  thereAndBack(context, removeTrack(barOf(context, 0)));
  expect(names(context)).toEqual(['Guitarra']);
  expect(removeTrack(barOf(context, 0))).toBeNull();
});

test('a removed instrument comes back with the changes made before', () => {
  const context = read();
  const voice = barOf(context, 1).voices[0];
  if (!voice) throw new Error('No voice');
  const note = commands.writePitch(voice, 1, 76, { duration: 4, dots: 0, triplet: false });
  const before = json(context);
  note.execute(context);
  const remove = removeTrack(barOf(context, 1));
  remove?.execute(context);
  remove?.undo(context);
  note.undo(context);
  expect(json(context)).toBe(before);
});

test('every ensemble can be added to a song', () => {
  for (const { parts } of Object.values(ENSEMBLES)) {
    const context = read();
    for (const part of parts) addTrack(barOf(context, 0), part).execute(context);
    expect(context.score.tracks).toHaveLength(parts.length + 2);
  }
});
