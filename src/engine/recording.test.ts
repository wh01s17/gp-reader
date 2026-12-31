import { importer, Settings } from '@coderline/alphatab';
import { expect, test } from 'vitest';
import type { SyncPoint } from '../domain/recording';
import { attachRecording, ownRecording, syncPointsOf, withoutRecording } from './recording';
import { toGp } from './saveGp';

const settings = new Settings();
const load = (bytes: Uint8Array) => importer.ScoreLoader.loadScoreFromBytes(bytes, settings);
const song = () => load(new TextEncoder().encode('\\title "Uno" . :1 5.3 | 7.3 | 8.3'));
const point = (bar: number, ms: number): SyncPoint => ({ bar, pass: 0, at: 0, ms });
const recording = (length: number, ...points: SyncPoint[]) => ({
  name: 'Ensayo',
  bytes: new Uint8Array(length).fill(7),
  points,
});

test('the recording someone adds never ends up in the saved file', () => {
  const score = song();
  attachRecording(score, recording(5000, point(0, 1500), point(2, 7500)));
  const saved = load(withoutRecording(score, false, () => toGp(score, settings)));
  expect(ownRecording(saved)).toBeNull();
  expect(syncPointsOf(saved)).toEqual([]);
  // Y sigue puesta.
  expect(syncPointsOf(score)).toHaveLength(2);
  expect(score.backingTrack?.rawAudioFile).toHaveLength(5000);

  attachRecording(score, null);
  expect(score.backingTrack).toBeUndefined();
  expect(syncPointsOf(score)).toEqual([]);
});

test('a draft keeps where the marks ended up, with the wait before the first one', () => {
  const score = song();
  const points = [point(0, 1500), point(2, 7500)];
  attachRecording(score, recording(5000, ...points));
  const bytes = withoutRecording(score, true, () => toGp(score, settings));
  const draft = load(bytes);
  expect(syncPointsOf(draft)).toEqual(points);
  expect(ownRecording(draft)).toBeNull();
});

test('the one that comes in the file stays there, with its marks', () => {
  const score = song();
  attachRecording(score, recording(3000, point(0, 400), point(1, 2400)));
  const file = load(toGp(score, settings));
  const own = ownRecording(file);
  expect(own?.bytes).toHaveLength(3000);
  expect(own?.points).toEqual([point(0, 400), point(1, 2400)]);

  attachRecording(file, recording(9000, point(0, 0)));
  const saved = load(withoutRecording(file, false, () => toGp(file, settings)));
  expect(ownRecording(saved)).toEqual(own);
});
