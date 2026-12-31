import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { QUARTER } from '../domain/editing';
import type { EditContext } from '../engine/editable';
import { dropMadeUpStrings } from '../engine/pitched';
import { toGp } from '../engine/saveGp';
import { nameChord, writeChord } from './chords';
import type { ScoreCommand } from './commands';

const settings = new alphaTab.Settings();
function load(bytes: Uint8Array): EditContext {
  const score = alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, settings);
  if (dropMadeUpStrings(score)) score.finish(settings);
  return { score, settings };
}
const read = (tex: string) => load(new TextEncoder().encode(`\\title "U" .\n${tex}`));
const json = ({ score }: EditContext) => alphaTab.model.JsonConverter.scoreToJson(score);
const voiceOf = ({ score }: EditContext) => {
  const voice = score.tracks[0]?.staves[0]?.bars[0]?.voices[0];
  if (!voice) throw new Error('Sin compás');
  return voice;
};
/** Nombre, dibujo y notas de cada tiempo. */
const seen = (context: EditContext) =>
  voiceOf(context).beats.map(({ chord, notes }) => [
    chord?.name ?? '',
    chord?.showDiagram
      ? `${chord.firstFret}:${chord.strings.join()}:${[...new Set(chord.barreFrets)]}`
      : '',
    notes
      .map((note) => (note.isStringed ? `${note.fret}.${note.string}` : note.realValue))
      .join(' '),
  ]);
const known = (context: EditContext) => [...(voiceOf(context).bar.staff.chords?.keys() ?? [])];

function run(context: EditContext, command: ScoreCommand | null): void {
  const before = json(context);
  expect(command?.execute(context)).toBe(true);
  const [after, look] = [json(context), seen(context)];
  command?.undo(context);
  expect(json(context)).toBe(before);
  command?.execute(context);
  expect(json(context)).toBe(after);
  expect(seen(load(toGp(context.score, settings)))).toEqual(look);
}

const C = { name: 'C', frets: [0, 1, 0, 2, 3, null], diagram: true };
const F = { name: 'F', frets: [1, 1, 2, 3, 3, 1], diagram: true };
const HIGH = { name: 'B♭m7♭5', frets: [null, 9, 9, 9, null, 6], diagram: true };

test('a chord replaces what was there and is kept with its drawing', () => {
  const context = read('\\track "G" \\staff {score tabs} 5.3 r (5.3 5.4) r');
  run(context, writeChord(voiceOf(context), 0, QUARTER, C));
  run(context, writeChord(voiceOf(context), 1, QUARTER, F));
  run(context, writeChord(voiceOf(context), 2, QUARTER, HIGH));
  expect(seen(context)).toEqual([
    ['C', '1:0,1,0,2,3,-1:', '0.6 1.5 0.4 2.3 3.2'],
    ['F', '1:1,1,2,3,3,1:1', '1.6 1.5 2.4 3.3 3.2 1.1'],
    ['Bbm7b5', '6:-1,9,9,9,-1,6:', '9.5 9.4 9.3 6.1'],
    ['', '', ''],
  ]);
});

test('a name can go alone, and unused drawings leave the list', () => {
  const context = read('\\track "G" \\staff {score tabs} 5.3 r r r');
  const [first] = voiceOf(context).beats;
  run(context, nameChord(first, 'F♯m7'));
  expect(seen(context)[0]).toEqual(['F#m7', '', '5.4']);
  expect(nameChord(first, 'F♯m7')).toBeNull();
  run(context, writeChord(voiceOf(context), 0, QUARTER, C));
  expect(known(context)).toHaveLength(1);
  run(context, nameChord(first, null));
  expect(known(context)).toEqual([]);
  expect(nameChord(first, null)).toBeNull();
});

test('without strings it writes the pitches, and drums take none', () => {
  const piano = read('\\track "P" \\staff {score} \\tuning piano \\instrument 0 c4 r r r');
  const midis = [60, 64, 67];
  expect(writeChord(voiceOf(piano), 0, QUARTER, C)).toBeNull();
  run(piano, writeChord(voiceOf(piano), 0, QUARTER, { name: 'C', midis, diagram: false }));
  expect(seen(piano)[0]).toEqual(['C', '', '60 64 67']);
});
