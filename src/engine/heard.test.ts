import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { heardNotes } from './heard';

const read = (tex: string) =>
  alphaTab.importer.ScoreLoader.loadScoreFromBytes(
    new TextEncoder().encode(`\\title "U" .\n${tex}`),
    new alphaTab.Settings(),
  ).tracks[0];
const lengths = (time: number[]) =>
  Object.fromEntries(time.flatMap((ticks, pitch) => (ticks ? [[pitch, ticks / 960]] : [])));

test('adds up how long each note sounds, in the bars asked for', () => {
  const track = read('\\track "G" \\staff {tabs} :2 0.6 3.5 | :4 (0.1 1.2) x.3 r 5.3 | :1 0.5');
  const all = heardNotes(track, null);
  expect(lengths(all.time)).toEqual({ 0: 4, 4: 3, 9: 4 });
  expect(all.last).toBe(9);
  const second = heardNotes(track, { start: 1, end: 1 });
  expect([lengths(second.time), second.last]).toEqual([{ 0: 2, 4: 1 }, 0]);
});

test('drums and empty tracks have no notes', () => {
  expect(heardNotes(undefined, null).last).toBeNull();
  expect(heardNotes(read('\\track "G" \\staff {tabs} r r r r'), null).last).toBeNull();
});
