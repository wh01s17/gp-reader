import { importer, type model, Settings } from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { dropMadeUpStrings } from './pitched';
import { toGp } from './saveGp';

const settings = new Settings();
const load = (bytes: Uint8Array) => importer.ScoreLoader.loadScoreFromBytes(bytes, settings);
const read = (tex: string) => load(new TextEncoder().encode(tex));
const notes = (score: model.Score) =>
  score.tracks.map((track) =>
    track.staves.map((staff) =>
      staff.bars.flatMap((bar) =>
        bar.voices.flatMap((voice) =>
          voice.beats.map((beat) =>
            beat.notes.map((note) => [note.realValue, note.isStringed, note.isTieDestination]),
          ),
        ),
      ),
    ),
  );

test('a flute or a piano saved as .gp comes back without strings', () => {
  const score = read(`\\title "Prueba" .
\\track "Flauta" \\staff {score} \\instrument 73 c6.4 d6 e6 f6 | f6{t}.4 r r r
\\track "Piano" \\staff {score} \\instrument 0 (c4 e4 g4).2 (c4 e4 g4).2 | r.1 \\staff {score} \\clef F4 c2.1 | c2.1
\\track "Guitarra" \\staff {score tabs} \\instrument 25 5.3.4 7.3 r r | r.1`);
  const saved = load(toGp(score, settings));
  expect(saved.tracks.map((track) => track.staves[0]?.isStringed)).toEqual([true, true, true]);

  expect(dropMadeUpStrings(saved)).toBe(true);
  saved.finish(settings);
  expect(saved.tracks.map((track) => track.staves[0]?.isStringed)).toEqual([false, false, true]);
  expect(notes(saved)).toEqual(notes(score));
  expect(dropMadeUpStrings(saved)).toBe(false);

  // Y otra vuelta: nada se corre al guardar de nuevo.
  const again = load(toGp(saved, settings));
  dropMadeUpStrings(again);
  expect(notes(again)).toEqual(notes(score));
});

test('a guitar or a violin with tablature keeps its strings', () => {
  const score = read(`\\title "Prueba" .
\\track "Guitarra" \\staff {score} \\tuning e4 b3 g3 d3 a2 e2 \\instrument 25 5.3.4 r r r
\\track "Violín" \\staff {score tabs} \\tuning e5 a4 d4 g3 \\instrument 40 5.3.4 r r r`);
  expect(dropMadeUpStrings(score)).toBe(false);
  expect(score.tracks.every((track) => track.staves[0]?.isStringed)).toBe(true);
});
