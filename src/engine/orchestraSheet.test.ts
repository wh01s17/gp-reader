import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { dressed } from './orchestraSheet';

const { BracketExtendMode, JsonConverter, TrackNamePolicy } = alphaTab.model;

function read() {
  const part = (name: string, program: number) =>
    `\\track "${name}" \\staff {score} \\instrument ${program} c4.1 | d4.1`;
  const tex = [part('Violín', 40), part('Violonchelo', 42), part('Trompeta', 56)].join('\n');
  return alphaTab.importer.ScoreLoader.loadAlphaTex(tex);
}

test('families share a bracket only while the sheet is drawn', () => {
  const score = read();
  const before = JsonConverter.scoreToJson(score);
  const seen = dressed(score, true, null, () => ({
    programs: score.tracks.map((track) => track.playbackInfo.program),
    names: score.tracks.map((track) => track.shortName),
    brackets: score.stylesheet.bracketExtendMode,
    policy: score.stylesheet.multiTrackTrackNamePolicy,
  }));
  expect(seen.programs[0]).toBe(seen.programs[1]);
  expect(seen.programs[0]).not.toBe(seen.programs[2]);
  expect(seen.names).toEqual(['Violín', 'Violonc.', 'Trompeta']);
  expect(seen.brackets).toBe(BracketExtendMode.GroupSimilarInstruments);
  expect(seen.policy).toBe(TrackNamePolicy.AllSystems);
  expect(JsonConverter.scoreToJson(score)).toBe(before);
});

test('the score comes back also when drawing fails', () => {
  const score = read();
  const before = JsonConverter.scoreToJson(score);
  expect(() =>
    dressed(score, true, null, () => {
      throw new Error('no');
    }),
  ).toThrow('no');
  expect(JsonConverter.scoreToJson(score)).toBe(before);
});
