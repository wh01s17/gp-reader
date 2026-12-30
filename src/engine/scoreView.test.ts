import type * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { separateDrums } from './scoreView';

test('each drum track gets the percussion channel of its own port', () => {
  const track = (isPercussion: boolean, channel: number) => ({
    isPercussion,
    playbackInfo: { primaryChannel: channel, secondaryChannel: channel },
  });
  const tracks = [track(true, 9), track(false, 0), track(true, 9), track(true, 9)];
  separateDrums({ tracks } as unknown as alphaTab.model.Score);
  expect(tracks.map((t) => t.playbackInfo.primaryChannel)).toEqual([9, 0, 25, 41]);
  expect(tracks.map((t) => t.playbackInfo.secondaryChannel)).toEqual([9, 0, 25, 41]);
});
