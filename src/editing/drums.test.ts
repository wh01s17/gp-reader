import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { QUARTER } from '../domain/editing';
import { DRUM_KIT } from '../domain/ensembles';
import type { EditContext } from '../engine/editable';
import { toGp } from '../engine/saveGp';
import type { ScoreCommand } from './commands';
import { changeHit, lineOfHit, midiOfHit, toggleHit } from './drums';
import { toggleEffect } from './effects';
import { addTrack } from './tracks';

const settings = new alphaTab.Settings();
const load = (data: string | Uint8Array): EditContext => ({
  score: alphaTab.importer.ScoreLoader.loadScoreFromBytes(
    typeof data === 'string' ? new TextEncoder().encode(data) : data,
    settings,
  ),
  settings,
});
const reopened = ({ score }: EditContext) => load(toGp(score, settings));
const voiceOf = ({ score }: EditContext, track = 0) => {
  const voice = score.tracks[track]?.staves[0]?.bars[0]?.voices[0];
  if (!voice) throw new Error('Sin compás');
  return voice;
};
const json = ({ score }: EditContext) => alphaTab.model.JsonConverter.scoreToJson(score);
function run(context: EditContext, command: ScoreCommand | null) {
  const before = json(context);
  expect(command?.execute(context)).toBe(true);
  command?.undo(context);
  expect(json(context)).toBe(before);
  command?.execute(context);
}
/** Los golpes de cada tiempo, en General MIDI. */
const hits = (context: EditContext, track = 0) =>
  voiceOf(context, track).beats.map((beat) => beat.notes.map(midiOfHit).sort((a, b) => a - b));

function groove(context: EditContext, track: number) {
  const voice = voiceOf(context, track);
  const write = (index: number, midi: number) =>
    run(context, toggleHit(voice, index, midi, QUARTER));
  write(0, 36);
  write(0, 42);
  write(1, 38);
  write(1, 42);
  write(2, 36);
  write(2, 64);
  write(3, 38);
  write(3, 49);
}
const GROOVE = [
  [36, 42],
  [38, 42],
  [36, 64],
  [38, 49],
];

test('a new kit goes last, is written on and keeps its hits in the file', () => {
  const context = load('\\track "Guitarra" \\staff {tabs} :4 5.3 7.3 8.3 7.3');
  run(context, addTrack(voiceOf(context).bar, DRUM_KIT));
  const [, track] = context.score.tracks;
  expect(track?.isPercussion).toBe(true);
  expect(track?.playbackInfo.primaryChannel).toBe(9);
  groove(context, 1);
  expect(hits(context, 1)).toEqual(GROOVE);
  const saved = reopened(context);
  expect(saved.score.tracks[1]?.isPercussion).toBe(true);
  expect(hits(saved, 1)).toEqual(GROOVE);
});

test('writes on the kit of a file, whatever its order', () => {
  // Una lista corta: los golpes que faltan se suman al final.
  const context = load('\\track "B" \\instrument percussion \\articulation defaults :1 r');
  const [track] = context.score.tracks;
  if (!track) throw new Error('Sin batería');
  track.registerDefaultPercussionArticulations();
  track.percussionArticulations = track.percussionArticulations.slice(3, 6);
  groove(context, 0);
  expect(hits(context)).toEqual(GROOVE);
  expect(hits(reopened(context))).toEqual(GROOVE);
});

test('the same hit again is removed, and an open hi-hat replaces the closed one', () => {
  const context = load('\\track "B" \\instrument percussion :4 36 r r r');
  const voice = voiceOf(context);
  run(context, toggleHit(voice, 0, 42, QUARTER));
  run(context, toggleHit(voice, 0, 46, QUARTER));
  expect(hits(context)[0]).toEqual([36, 46]);
  run(context, toggleHit(voice, 0, 36, QUARTER));
  run(context, toggleHit(voice, 0, 46, QUARTER));
  expect(hits(context)[0]).toEqual([]);
  // Queda el silencio: el compás no se acorta.
  expect(voice.beats).toHaveLength(4);
});

test('a hit changes into the one beside it with its accent, unless it is already there', () => {
  const context = load('\\track "B" \\instrument percussion :4 (38{ac} 48) r r r');
  const [snare, tom] = voiceOf(context).beats[0]?.notes ?? [];
  if (!snare || !tom) throw new Error('Sin golpes');
  expect([snare, tom].map(lineOfHit)).toEqual([3, 2]);
  expect(changeHit(snare, 48)).toBeNull();
  run(context, changeHit(snare, 47));
  expect(hits(context)[0]).toEqual([47, 48]);
  expect(snare.accentuated).not.toBe(0);
});

test('a grace hit is on the same drum, and bends are for strings', () => {
  const context = load('\\track "B" \\instrument percussion :4 38 r r r');
  const [beat] = voiceOf(context).beats;
  const note = beat?.notes[0];
  for (const id of ['bend', 'trill', 'vibrato'] as const)
    expect(toggleEffect(beat ? [beat] : [], note, id)).toBeNull();
  run(context, toggleEffect(beat ? [beat] : [], note, 'grace'));
  run(context, toggleEffect(beat ? [beat] : [], note, 'ghost'));
  for (const each of [context, reopened(context)]) {
    expect(hits(each).slice(0, 2)).toEqual([[38], [38]]);
    expect(voiceOf(each).beats[0]?.graceType).not.toBe(0);
    expect(voiceOf(each).beats[1]?.notes[0]?.isGhost).toBe(true);
  }
});
