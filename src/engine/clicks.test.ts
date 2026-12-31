import { importer, midi, Settings } from '@coderline/alphatab';
import { expect, test } from 'vitest';
import type { Accents, Subdivision } from '../domain/metronome';
import { placeClicks } from './clicks';

function clicksOf(tex: string, subdivision: Subdivision, accents: Accents = {}) {
  const settings = new Settings();
  const score = importer.ScoreLoader.loadAlphaTex(tex, settings);
  const file = new midi.MidiFile();
  new midi.MidiFileGenerator(score, settings, new midi.AlphaSynthMidiFileHandler(file)).generate();
  const others = () => file.events.filter((e) => !(e instanceof midi.AlphaTabMetronomeEvent));
  const before = others();
  placeClicks(file, subdivision, accents);
  // Lo demás queda igual, y todo en orden.
  expect(others()).toEqual(before);
  const ticks = file.events.map((event) => event.tick);
  expect(ticks).toEqual([...ticks].sort((a, b) => a - b));

  /** 3 acento, 2 pulso, 1 subdivisión. */
  const levels = new Map<number, number>();
  for (const event of file.events)
    if (event instanceof midi.AlphaTabMetronomeEvent)
      levels.set(
        event.tick,
        (levels.get(event.tick) ?? 0) + (event.metronomeNumerator === 0 ? 2 : 1),
      );
  return { file, levels: [...levels] };
}
const pattern = (...args: Parameters<typeof clicksOf>) =>
  clicksOf(...args)
    .levels.map(([, level]) => level)
    .join('');

const FOUR = ':4 r r r r | r r r r';
const SIX = '\\ts 6 8 :8 r r r r r r';

test('accents, beats and subdivisions have three different strengths', () => {
  expect(pattern(FOUR, 1)).toBe('32223222');
  expect(pattern(FOUR, 2)).toBe('3121212131212121');
  expect(pattern(FOUR, 3)).toBe('311211211211311211211211');
  expect(pattern(SIX, 1)).toBe('322322');
  expect(pattern(SIX, 2)).toBe('312121312121');
});

test('the chosen accents replace the usual ones only in their meter', () => {
  const accents = { '4/4': [1, 3], '6/8': [] };
  expect(pattern(FOUR, 1, accents)).toBe('23232323');
  expect(pattern(SIX, 1, accents)).toBe('222222');
  expect(pattern(':4 r r r r | \\ts 3 4 r r r', 1, accents)).toBe('2323322');
});

test('clicks are evenly spread, also across a change of meter', () => {
  const { levels } = clicksOf(':4 r r r r | \\ts 6 8 :8 r r r r r r', 4);
  const gaps = levels.slice(1).map(([tick], i) => tick - (levels[i]?.[0] ?? 0));
  expect(gaps.slice(0, 16)).toEqual(Array(16).fill(240));
  expect(gaps.slice(16)).toEqual(Array(23).fill(120));
});

test('the first click of each moment tells the count-in how far the grid is', () => {
  const { file } = clicksOf(FOUR, 4);
  const first = new Map<number, midi.AlphaTabMetronomeEvent>();
  for (const event of file.events)
    if (event instanceof midi.AlphaTabMetronomeEvent && !first.has(event.tick))
      first.set(event.tick, event);
  // Lo que falta para completar un compás desde cualquier clic: como calcula alphaTab la cuenta.
  for (const [tick, click] of first) {
    const length = (4 + click.metronomeNumerator) * click.metronomeDurationInTicks;
    // Desde el primer pulso, un compás justo: por encima de 4 sonaría un clic de más.
    if (tick % 3840 === 0) expect(Math.ceil(length / 960)).toBe(4);
    expect(Math.round(length) % 960).toBe(tick % 960);
  }
});
