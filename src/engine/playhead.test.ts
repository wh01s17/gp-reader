import { expect, test } from 'vitest';
import { Playhead } from './playhead';

// 100 BPM: 960 ticks cada 600 ms.
const RATE = 1.6;

test('fills in the time between reports', () => {
  const head = new Playhead();
  head.report(0, RATE, 1000);
  head.report(107, RATE, 1067);
  expect(head.tickAt(1067)).toBe(107);
  expect(head.tickAt(1117)).toBeCloseTo(187);
});

test('does not go back when a report comes slightly behind', () => {
  const head = new Playhead();
  head.report(0, RATE, 0);
  head.report(107, RATE, 67);
  const guessed = head.tickAt(137);
  head.report(200, RATE, 138);
  expect(head.tickAt(138)).toBe(guessed);
  expect(head.tickAt(170)).toBeGreaterThan(guessed);
});

test('stays put during the count-in, after a jump and when reports stop', () => {
  const head = new Playhead();
  head.report(480, RATE, 0);
  head.report(480, RATE, 67);
  expect(head.tickAt(130)).toBe(480);

  head.report(590, RATE, 134);
  head.report(0, RATE, 201);
  expect(head.tickAt(260)).toBe(0);

  head.report(100, RATE, 268);
  expect(head.tickAt(9000)).toBe(100 + RATE * 150);
  head.reset(3840);
  expect(head.tickAt(9100)).toBe(3840);
});
