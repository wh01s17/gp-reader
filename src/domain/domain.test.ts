import { describe, expect, test } from 'vitest';
import { normalizeRange, rangeContains } from './bars';
import { songId } from './songId';
import { bpmRange, clampSpeed, effectiveBpm, speedForBpm, stepSpeed } from './speed';
import { normalizeTrainer, speedAfterLaps } from './trainer';

describe('speed', () => {
  test('steps land on multiples of 5 %', () => {
    expect(stepSpeed(1, -1)).toBe(0.95);
    expect(stepSpeed(0.72, 1)).toBe(0.75);
    expect(stepSpeed(0.72, -1)).toBe(0.7);
    expect(stepSpeed(0.95, 1)).toBe(1);
  });
  test('six steps down from 100 % reach 70 %', () => {
    let speed = 1;
    for (let i = 0; i < 6; i++) speed = stepSpeed(speed, -1);
    expect(speed).toBe(0.7);
  });
  test('stays within limits', () => {
    expect(stepSpeed(0.25, -1)).toBe(0.25);
    expect(stepSpeed(2, 1)).toBe(2);
    expect(clampSpeed(Number.NaN)).toBe(1);
    expect(clampSpeed(9)).toBe(2);
  });
  test('shows the resulting tempo', () => expect(effectiveBpm(100, 0.7)).toBe(70));
  test('any BPM within reach is the one that sounds', () => {
    for (const tempo of [37, 100, 101, 187, 300]) {
      const { min, max } = bpmRange(tempo);
      for (let bpm = min; bpm <= max; bpm++)
        expect(effectiveBpm(tempo, speedForBpm(bpm, tempo))).toBe(bpm);
    }
    expect(speedForBpm(9, 100)).toBe(0.25);
  });
  test('steps from an in-between speed land on multiples of 5 %', () => {
    expect(stepSpeed(0.724, 1)).toBe(0.75);
    expect(stepSpeed(0.704, -1)).toBe(0.7);
  });
});

describe('trainer', () => {
  const config = { from: 0.6, to: 0.72, step: 0.05, lapsPerStep: 2 };
  test('rises every N laps and stops at the target', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 40].map((laps) => speedAfterLaps(config, laps))).toEqual([
      0.6, 0.6, 0.65, 0.65, 0.7, 0.7, 0.72, 0.72,
    ]);
  });
  test('repairs impossible settings', () => {
    expect(normalizeTrainer({ from: 0.9, to: 0.5, step: 0, lapsPerStep: 0 })).toEqual({
      from: 0.9,
      to: 0.9,
      step: 0.01,
      lapsPerStep: 1,
    });
  });
});

describe('bars', () => {
  test('orders and clamps', () => {
    expect(normalizeRange(9, 2, 8)).toEqual({ start: 2, end: 7 });
    expect(normalizeRange(Number.NaN, 3, 8)).toEqual({ start: 0, end: 3 });
  });
  test('range is inclusive', () => {
    expect(rangeContains({ start: 2, end: 4 }, 4)).toBe(true);
    expect(rangeContains({ start: 2, end: 4 }, 5)).toBe(false);
  });
});

test('songId depends on content', () => {
  const a = songId(new Uint8Array([1, 2, 3]));
  expect(songId(new Uint8Array([1, 2, 3]))).toBe(a);
  expect(songId(new Uint8Array([1, 2, 4]))).not.toBe(a);
});
