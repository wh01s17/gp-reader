import { expect, test } from 'vitest';
import { createFeed } from './feed';

test('whoever arrives late gets the last value, and nothing after leaving', () => {
  const feed = createFeed<number>();
  const early: number[] = [];
  const late: number[] = [];
  const stop = feed.on((value) => early.push(value));
  feed.emit(1);
  feed.emit(2);
  feed.on((value) => late.push(value));
  stop();
  feed.emit(3);
  expect([early, late]).toEqual([
    [1, 2],
    [2, 3],
  ]);
});
