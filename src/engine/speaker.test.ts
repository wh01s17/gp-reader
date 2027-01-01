import { afterEach, expect, test, vi } from 'vitest';
import { fixOutputLatency } from './outputLatency';
import { soften } from './speaker';

afterEach(() => {
  vi.unstubAllGlobals();
});

test('leaves usual levels alone and rounds the peaks below 1', () => {
  for (const sample of [0, 0.3, -0.75, 0.75]) expect(soften(sample)).toBe(sample);
  expect(soften(1)).toBeCloseTo(0.94, 2);
  expect(soften(-4)).toBe(-soften(4));
  expect(soften(4)).toBeLessThanOrEqual(1);
  let last = 0;
  for (let sample = 0; sample <= 2; sample += 0.01) {
    expect(soften(sample)).toBeGreaterThanOrEqual(last);
    last = soften(sample);
  }
});

test.each([
  ['Mozilla/5.0 Gecko/20100101 Firefox/162.0', 0.035, 0],
  ['Mozilla/5.0 Chrome/150.0', 0.2, 1],
])('only Firefox is never asked for its delay: %s', (userAgent, latency, asked) => {
  const ask = vi.fn(() => 0.2);
  vi.stubGlobal('navigator', { userAgent });
  vi.stubGlobal(
    'AudioContext',
    class {
      get outputLatency() {
        return ask();
      }
    },
  );
  fixOutputLatency();
  expect(new AudioContext().outputLatency).toBe(latency);
  expect(ask).toHaveBeenCalledTimes(asked);
});
