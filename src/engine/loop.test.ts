import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { beatLoop, loopTicks } from './loop';

test('a loop across bars keeps each endpoint relative to its own bar in either direction', () => {
  const settings = new alphaTab.Settings();
  const score = alphaTab.importer.ScoreLoader.loadAlphaTex(
    ':4 r r r 0.6 | :8 r 2.5 r r :2 r',
    settings,
  );
  const handler = new alphaTab.midi.AlphaSynthMidiFileHandler(new alphaTab.midi.MidiFile());
  const generator = new alphaTab.midi.MidiFileGenerator(score, settings, handler);
  generator.generate();
  const cache = generator.tickLookup;
  const bars = score.tracks[0]?.staves[0]?.bars;
  const a = bars?.[0]?.voices[0]?.beats[3];
  const b = bars?.[1]?.voices[0]?.beats[1];
  const [first, last] = cache.masterBars;
  if (!a || !b || !first || !last) throw new Error('Missing beats');
  const range = beatLoop(cache, a, b);
  expect(beatLoop(cache, b, a)).toEqual(range);
  expect(loopTicks(range, first, last)).toEqual({ start: 2880, end: 4800 });
});

test('old settings and offsets outside an edited bar use the full bar', () => {
  const bar = { start: 3840, end: 4800 };
  const range = { start: 1, end: 1 };
  expect(loopTicks(range, bar, bar)).toEqual(bar);
  expect(loopTicks({ ...range, offsets: { start: 1920, end: 2880 } }, bar, bar)).toEqual(bar);
});
