import { readFileSync } from 'node:fs';
import { importer, type model, Settings } from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { describeTracks, joinLinkedStaves, separateDrums } from './scoreView';

test('each drum track gets the percussion channel of its own port', () => {
  const track = (isPercussion: boolean, channel: number) => ({
    isPercussion,
    playbackInfo: { primaryChannel: channel, secondaryChannel: channel },
  });
  const tracks = [track(true, 9), track(false, 0), track(true, 9), track(true, 9)];
  separateDrums({ tracks } as unknown as model.Score);
  expect(tracks.map((t) => t.playbackInfo.primaryChannel)).toEqual([9, 0, 25, 41]);
  expect(tracks.map((t) => t.playbackInfo.secondaryChannel)).toEqual([9, 0, 25, 41]);
});

const xml = readFileSync('e2e/fixtures/dos-pentagramas.musicxml');
const loadLinked = () =>
  importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(xml), new Settings());

test('a guitar written as notation plus tab becomes one staff that can show both', () => {
  const score = loadLinked();
  expect(score.tracks.map((track) => track.staves.length)).toEqual([2, 1]);
  expect(joinLinkedStaves(score)).toBe(true);
  expect(joinLinkedStaves(score)).toBe(false);
  const [guitar, flute] = describeTracks(score);
  expect(guitar).toMatchObject({ kind: 'stringed', tuning: [64, 59, 55, 50, 45, 40], program: 25 });
  expect(guitar?.notesPerBar).toEqual([4, 4, 4, 4]);
  expect(flute).toMatchObject({ kind: 'pitched', tuning: [], program: 73 });
});

test('two staves with different notes are both kept, and the tab gives the tuning', () => {
  const score = loadLinked();
  const note = score.tracks[0]?.staves[1]?.bars[0]?.voices[0]?.beats[0]?.notes[0];
  if (!note) throw new Error('no note');
  note.fret += 1;
  expect(joinLinkedStaves(score)).toBe(false);
  expect(score.tracks[0]?.staves).toHaveLength(2);
  expect(describeTracks(score)[0]?.tuning).toHaveLength(6);
});
