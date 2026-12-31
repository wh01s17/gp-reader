import { expect, test } from 'vitest';
import { figuresIn, type Pulse, stepOf } from './rhythm';

const four: Pulse[] = [0, 24, 48, 72].map((start) => ({ start, length: 24, compound: false }));
const [first] = four as [Pulse];

test('the subdivision follows what is played, even when it shakes', () => {
  expect(stepOf(first, [])).toBe(12);
  expect(stepOf(first, [0, 12])).toBe(12);
  expect(stepOf(first, [0.6, 13.2])).toBe(12);
  expect(stepOf(first, [0.7, 6.8, 11.5, 18.6])).toBe(6);
  expect(stepOf(first, [0, 8, 16])).toBe(8);
  expect(stepOf(first, [0.5, 15.4])).toBe(8);
  expect(stepOf(first, [0, 4, 8, 12, 16, 20])).toBe(4);
  expect(stepOf(first, [0, 6, 12, 18, 21])).toBe(3);
  // Un pulso de 6/8 ya son tres corcheas.
  expect(stepOf({ start: 0, length: 36, compound: true }, [0, 12, 24])).toBe(12);
});

const write = (start: number, end: number, steps: Record<number, number> = {}, pulses = four) =>
  figuresIn(start, end, pulses, (pulse) => steps[pulse.start] ?? 12)
    .map(({ duration, dotted, triplet }) => `${duration}${dotted ? '.' : ''}${triplet ? 't' : ''}`)
    .join(' ');

test('lengths become as few figures as can be read', () => {
  expect(write(0, 96)).toBe('1');
  expect(write(0, 36)).toBe('4.');
  expect(write(12, 36)).toBe('4');
  expect(write(12, 48)).toBe('4.');
  expect(write(12, 96)).toBe('8 2.');
  expect(write(6, 24, { 0: 6 })).toBe('8.');
  expect(write(18, 48, { 0: 6 })).toBe('16 4');
  expect(write(0, 16, { 0: 8 })).toBe('4t');
  expect(write(16, 48, { 0: 8 })).toBe('8t 4');
  // No termina a mitad de un tresillo con una figura común.
  expect(write(0, 32, { 24: 8 })).toBe('4 8t');
  const six = [0, 36].map((start) => ({ start, length: 36, compound: true }));
  expect(write(0, 72, {}, six)).toBe('2.');
  expect(write(24, 36, {}, six)).toBe('8');
});

test('the figures always fill the span', () => {
  const steps = [12, 6, 3, 8, 4];
  for (const a of steps)
    for (const b of steps)
      for (let start = 0; start < 24; start += a)
        for (let end = 24; end <= 48; end += b) {
          const figures = figuresIn(start, end, four, (pulse) => (pulse.start ? b : a));
          const length = figures.reduce((sum, each) => sum + each.length, 0);
          expect(length, `${a} ${b} ${start}-${end}`).toBe(end - start);
        }
});
