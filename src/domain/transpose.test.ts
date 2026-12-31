import { expect, test } from 'vitest';
import { clampTranspose, heardTrack, heardView, totalTranspose, transposeText } from './transpose';
import type { TrackMix, TrackView } from './types';

test('semitones are whole and stay within an octave', () => {
  expect([13, -40, 2.4, Number.NaN, '3', null].map(clampTranspose)).toEqual([12, -12, 2, 0, 0, 0]);
  expect([2, 0, -3].map(transposeText)).toEqual(['+2', '0', '−3']);
});

test('transposing changes what is heard and never where it is played', () => {
  const note = { string: 6, fret: 3, midi: 43, isDead: false };
  const view = { current: [note], struck: [note], next: [], bar: [note] };
  expect(heardView(view, 2).current).toEqual([{ ...note, midi: 45 }]);
  expect(note.midi).toBe(43);
  const track = { tuning: [64, 40], range: { low: 40, high: 70 }, capo: 2 } as TrackView;
  expect(heardTrack(track, -2)).toMatchObject({
    tuning: [62, 38],
    range: { low: 38, high: 68 },
    capo: 2,
  });
});

test('song and track add up, and drums never move', () => {
  const mix = { transpose: -5 } as TrackMix;
  expect(totalTranspose({ kind: 'stringed' } as TrackView, mix, 2)).toBe(-3);
  expect(totalTranspose({ kind: 'percussion' } as TrackView, mix, 2)).toBe(0);
});
