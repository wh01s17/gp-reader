import { existsSync, readFileSync } from 'node:fs';
import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { clearBars } from '../editing/clipboard';
import { writeFret } from '../editing/commands';
import { toGp } from './saveGp';
import { notePrints, restoreSigns, withSigns, writeOut } from './simile';

type Score = alphaTab.model.Score;
const { ScoreLoader } = alphaTab.importer;
const settings = new alphaTab.Settings();

const read = (tex: string) => ScoreLoader.loadAlphaTex(tex, settings);
const saved = (score: Score) =>
  ScoreLoader.loadScoreFromBytes(
    withSigns(score, () => toGp(score, settings)),
    settings,
  );
const barsOf = (score: Score) => score.tracks[0]?.staves[0]?.bars ?? [];
/** Cada compás: su signo o sus trastes. */
const written = (score: Score) =>
  barsOf(score).map((bar) =>
    bar.simileMark
      ? `%${bar.simileMark}`
      : bar.voices
          .flatMap((voice) => voice.beats.flatMap((beat) => beat.notes.map((note) => note.fret)))
          .join(' '),
  );
/** Todo lo que suena, con su momento. */
function heard(score: Score): string[] {
  const file = new alphaTab.midi.MidiFile();
  const handler = new alphaTab.midi.AlphaSynthMidiFileHandler(file);
  new alphaTab.midi.MidiFileGenerator(score, settings, handler).generate();
  return file.events
    .filter((event) => event instanceof alphaTab.midi.NoteEvent)
    .map((event) => `${event.tick} ${event.track} ${event.noteKey} ${event.type}`)
    .sort();
}

const RIFF = `\\track "A" \\staff {tabs} \\ts 2 4 :8 5.4{h} 7.4 5.4{ss} 3.4 | (2.4 0.5) -.4 :4 7.3 |
  \\simile firstofdouble r | \\simile secondofdouble r | \\simile simple r | \\simile none :2 12.1 |
  \\simile firstofdouble r | \\simile secondofdouble r`;
const A = '5 7 5 3';
const B = '2 0 2 7';
const SIGNS = [A, B, '%2', '%3', '%1', '12', '%2', '%3'];

test('the signs become the notes they repeat, and sound the same', () => {
  const score = read(RIFF);
  expect(written(score)).toEqual(SIGNS);
  const before = heard(score);
  expect(writeOut(score, settings)).toBe(true);
  // El último par repite al quinto, que a su vez repite al segundo.
  expect(written(score)).toEqual([A, B, A, B, B, '12', B, '12']);
  expect(heard(score)).toEqual(before);
  const beats = barsOf(score).flatMap((bar) => bar.voices.flatMap((voice) => voice.beats));
  expect(new Set(beats.map((beat) => beat.id)).size).toBe(beats.length);
  // Los enlaces quedan dentro de cada copia.
  for (const beat of beats)
    for (const { hammerPullDestination, slideTarget, tieOrigin } of beat.notes)
      for (const other of [hammerPullDestination, slideTarget, tieOrigin])
        if (other) expect(other.beat.voice.bar).toBe(beat.voice.bar);
});

test('the file keeps its signs, and they can come back', () => {
  const score = read(RIFF);
  const before = heard(score);
  writeOut(score, settings);
  expect(written(saved(score))).toEqual(SIGNS);
  expect(written(score)[2]).toBe(A);
  restoreSigns(score, settings);
  expect(written(score)).toEqual(SIGNS);
  expect(heard(score)).toEqual(before);
  expect(restoreSigns(score, settings)).toBe(false);
  expect(writeOut(score, settings)).toBe(true);
  expect(heard(score)).toEqual(before);
});

test('what was edited is saved as it looks, and undoing brings its sign back', () => {
  const score = read(RIFF);
  writeOut(score, settings);
  notePrints(score);
  const context = { score, settings };
  const voice = barsOf(score)[3]?.voices[0];
  if (!voice) throw new Error('no voice');
  const edit = writeFret(voice, 2, 3, 9, { duration: 4, dots: 0, triplet: false });
  edit.execute(context);
  // Cambió la mitad del par: se escriben los dos, y los que venían de ahí, que ya dirían otra cosa.
  expect(written(saved(score))).toEqual([A, B, A, '2 0 2 9', B, '12', B, '12']);
  edit.undo(context);
  expect(written(saved(score))).toEqual(SIGNS);

  const [first] = barsOf(score);
  if (!first) throw new Error('no bar');
  const clear = clearBars(first, { start: 0, end: 0 }, true);
  clear.execute(context);
  expect(written(saved(score))).toEqual(['', B, A, B, B, '12', B, '12']);
  clear.undo(context);
  expect(written(saved(score))).toEqual(SIGNS);
});

test('a song without signs is left alone', () => {
  const score = read('5.4 7.4 | 5.4');
  expect(writeOut(score, settings)).toBe(false);
  expect(restoreSigns(score, settings)).toBe(false);
});

const sample = 'test-corpus/guitarpro7/simile-mark.gp';
test.runIf(process.env.CORPUS && existsSync(sample))(
  'a real file sounds and saves the same',
  () => {
    const score = ScoreLoader.loadScoreFromBytes(new Uint8Array(readFileSync(sample)), settings);
    const [signs, sound] = [written(score), heard(score)];
    writeOut(score, settings);
    expect(written(score).join()).not.toContain('%');
    expect(heard(score)).toEqual(sound);
    expect(written(saved(score))).toEqual(signs);
  },
);
