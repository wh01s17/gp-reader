import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { TrackTimeline } from './frames';

function timeline(tex: string, trackIndex = 0) {
  const settings = new alphaTab.Settings();
  const score = alphaTab.importer.ScoreLoader.loadAlphaTex(tex, settings);
  const handler = new alphaTab.midi.AlphaSynthMidiFileHandler(new alphaTab.midi.MidiFile());
  const generator = new alphaTab.midi.MidiFileGenerator(score, settings, handler);
  generator.generate();
  return { line: new TrackTimeline(generator.tickLookup.masterBars, trackIndex) };
}

/** Lo que marca el mástil en cada momento, como "traste.cuerda". */
const positions = (line: TrackTimeline) =>
  line.starts.map((_, i) =>
    line
      .view(i)
      .current.map((note) => `${note.fret}.${note.string}`)
      .sort()
      .join(' '),
  );

test('every position matches the tab, repeats included', () => {
  const { line } = timeline(`\\track "A" \\staff {tabs} \\tuning e4 b3 g3 d3 a2 e2
    \\ro :4 0.6 3.5 (2.4 2.3) r | \\rc 2 :2 5.1 x.2 | :1 12.1`);
  const twice = ['0.6', '3.5', '2.3 2.4', '', '5.1', '0.2'];
  expect(positions(line)).toEqual([...twice, ...twice, '12.1']);
  expect(line.starts.slice(5, 8)).toEqual([5760, 7680, 8640]);
  expect(line.view(5).current[0]?.isDead).toBe(true);
  // Salta el silencio, y el compás reúne sus notas sin repetir.
  expect(line.view(2).next[0]).toMatchObject({ fret: 5, string: 1 });
  expect(line.view(0).bar).toHaveLength(4);
});

test('bars that repeat the previous ones show the notes that sound', () => {
  const { line } = timeline(`\\track "A" \\staff {tabs} \\ts 2 4 :4 0.6 3.5 | 5.1 2.4 |
    \\simile firstofdouble r | \\simile secondofdouble r | \\simile simple r | \\simile none :2 12.1`);
  const pair = ['0.6', '3.5', '5.1', '2.4'];
  expect(positions(line)).toEqual([...pair, ...pair, '5.1', '2.4', '12.1']);
  expect(line.starts).toEqual([...Array(10).keys(), 10].map((beat) => beat * 960));
  expect(line.view(4).struck).toHaveLength(1);
  expect(line.view(4).bar).toHaveLength(2);
});

test('only the notes played right now strike their string', () => {
  const { line } = timeline('\\track "A" \\staff {tabs} :4 (0.6 2.4) 3.5 -.5 3.5');
  const struck = line.starts.map((_, i) => line.view(i).struck.map((note) => note.string));
  expect(struck).toEqual([[6, 4], [5], [], [5]].map((strings) => expect.arrayContaining(strings)));
  expect(struck.map((strings) => strings.length)).toEqual([2, 1, 0, 1]);
});

test('a capo moves the fingers and the pitch', () => {
  const { line } = timeline('\\track "A" \\staff {tabs} \\capo 3 :4 0.6 2.5 r r');
  expect(line.view(0).current).toEqual([{ string: 6, fret: 3, midi: 43, isDead: false }]);
  expect(line.view(1).current).toEqual([{ string: 5, fret: 5, midi: 50, isDead: false }]);
});

test('strings count from the highest on basses and seven-string guitars', () => {
  const bass = timeline('\\track "B" \\staff {tabs} \\tuning g2 d2 a1 e1 b0 :4 0.5 3.1 r r').line;
  expect(bass.view(0).current).toEqual([{ string: 5, fret: 0, midi: 23, isDead: false }]);
  expect(bass.view(1).current[0]).toMatchObject({ string: 1, midi: 46 });
  const seven = timeline(
    '\\track "G" \\staff {tabs} \\tuning e4 b3 g3 d3 a2 e2 b1 :4 0.7 0.1 r r',
  ).line;
  expect(seven.view(0).current[0]).toMatchObject({ string: 7, midi: 35 });
  expect(seven.view(1).current[0]).toMatchObject({ string: 1, midi: 64 });
});

test('follows only its own track', () => {
  const { line } = timeline(
    `\\track "A" \\staff {tabs} \\ro :2 1.1 2.1 | \\rc 2 :1 3.1
     \\track "B" \\staff {tabs} :4 5.1 6.1 7.1 8.1 | :1 9.1`,
  );
  expect(positions(line)).toEqual(['1.1', '2.1', '3.1', '1.1', '2.1', '3.1']);
  expect(line.indexAt(2000)).toBe(1);
  expect(line.indexAt(9700)).toBe(4);
});
