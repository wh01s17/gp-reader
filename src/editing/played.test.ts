import { importer, Settings } from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { pitchOf } from './commands';
import { writePlayed } from './played';

const settings = new Settings();
const read = (tex: string) => ({
  score: importer.ScoreLoader.loadAlphaTex(tex, settings),
  settings,
});
const QUARTER = { duration: 4, dots: 0, triplet: false } as const;

function play(context: ReturnType<typeof read>, index: number, midis: number[]) {
  const voice = context.score.tracks[0]?.staves[0]?.bars[0]?.voices[0];
  if (!voice) throw new Error('Sin voz');
  const command = writePlayed(voice, index, midis, QUARTER);
  command?.execute(context);
  const notes = voice.beats[index]?.notes ?? [];
  return command && notes.map((note) => [note.fret, pitchOf(note)]);
}

test('on strings, what is played stays near the hand and replaces what was there', () => {
  // La mano está en el traste 9: el Fa sostenido va en el 7, a su alcance, y no en el 2.
  const context = read('\\staff {tabs} :4 (9.3 9.4) 3.6 r r');
  expect(play(context, 1, [66])).toEqual([[7, 66]]);
  const open = play(read('\\staff {tabs} :4 r r r r'), 0, [40, 47, 52, 56, 59, 64]);
  expect(open?.map(([fret]) => fret).toSorted()).toEqual([0, 0, 0, 1, 2, 2]);
  // Más grave que la sexta cuerda.
  expect(play(context, 2, [30])).toBeNull();
});

test('without strings any pitch goes, and drums only take their hits once', () => {
  const piano = read('\\instrument piano \\tuning piano :4 c4 r r r');
  expect(play(piano, 1, [24, 60, 100])?.map(([, pitch]) => pitch)).toEqual([24, 60, 100]);
  const drums = read('\\instrument percussion :4 36 r r r');
  expect(play(drums, 1, [38, 42])).toHaveLength(2);
  // El hi-hat no puede estar abierto y cerrado a la vez.
  expect(play(drums, 2, [42, 46])).toBeNull();
});
