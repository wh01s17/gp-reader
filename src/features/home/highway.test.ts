import { expect, it, vi } from 'vitest';
import { neckGeometry } from '../instruments/neckGeometry';
import { drawHighway, type Stage } from './highway';
import { type RiffNote, trailOf } from './riff';

/** El alto de la estela que se dibuja en ese pulso, y si se dibuja la nota. */
function drawn(note: RiffNote, beat: number) {
  const ys: number[] = [];
  const moveTo = vi.fn((_x: number, y: number) => ys.push(y));
  const lineTo = vi.fn((_x: number, y: number) => ys.push(y));
  const roundRect = vi.fn();
  const fill = vi.fn();
  const gradient = { addColorStop: vi.fn() };
  const context = {
    clearRect: vi.fn(),
    beginPath: () => {
      ys.length = 0;
    },
    stroke: () => {
      ys.length = 0;
    },
    createLinearGradient: () => gradient,
    drawImage: vi.fn(),
    getTransform: () => ({ a: 1 }),
    moveTo,
    lineTo,
    roundRect,
    fill: () => {
      if (ys.length) fill(Math.max(...ys) - Math.min(...ys));
    },
  } as unknown as CanvasRenderingContext2D;
  const stage: Stage = {
    scene: {
      width: 1200,
      height: 700,
      left: 0,
      top: 500,
      neck: neckGeometry(1200, 200, 6, 24, false),
      colors: Array(6).fill('orange'),
      inks: Array(6).fill('black'),
      lane: 'gray',
      font: 'sans-serif',
      narrow: false,
      horizon: 0,
    },
    from: 0,
    to: 1200,
    pulse: 'gray',
    shades: [],
    numbers: new Map(),
  };
  drawHighway(context, stage, [note], beat);
  return { trail: (fill.mock.lastCall?.[0] as number) ?? 0, note: roundRect.mock.calls.length > 0 };
}

it('the trail of a long note keeps going into the neck until it is used up', () => {
  const long: RiffNote = { start: 8, length: 1.5, string: 1, fret: 17 };
  const before = drawn(long, 7.99);
  const after = drawn(long, 8.01);
  expect(before.note).toBe(true);
  expect(after.note).toBe(false);
  // Al tocar el mástil no hay salto.
  expect(Math.abs(before.trail - after.trail)).toBeLessThan(before.trail * 0.05);
  let last = after.trail;
  for (let beat = 8.1; beat < 8 + trailOf(long) - 0.2; beat += 0.1) {
    const { trail } = drawn(long, beat);
    expect(trail).toBeLessThan(last);
    expect(trail).toBeGreaterThan(0);
    last = trail;
  }
  expect(drawn(long, 8 + trailOf(long)).trail).toBe(0);
});
