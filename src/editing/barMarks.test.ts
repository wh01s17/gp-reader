import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { ALL_FIFTHS, accidentalsText, keyLabel, writtenFifths } from '../domain/barMarks';
import { METERS } from '../domain/newSong';
import type { EditContext } from '../engine/editable';
import { toGp } from '../engine/saveGp';
import * as barMarks from './barMarks';
import { removeBar } from './bars';
import type { ScoreCommand } from './commands';

const settings = new alphaTab.Settings();
const load = (bytes: Uint8Array): EditContext => ({
  score: alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, settings),
  settings,
});
const BARS = Array(6).fill('5.3.4 r r r').join(' | ');
const read = (bars = BARS) =>
  load(
    new TextEncoder().encode(
      `\\title "U" \\tempo 100 . \\track "Guitarra" \\staff {score tabs} ${bars}`,
    ),
  );
const reopen = ({ score }: EditContext) => load(toGp(score, settings));
const barAt = ({ score }: EditContext, index: number, track = 0) => {
  const bar = score.tracks[track]?.staves[0]?.bars[index];
  if (!bar) throw new Error('Sin compás');
  return bar;
};
const run = (context: EditContext, index: number, make: (bar: never) => ScoreCommand | null) =>
  make(barAt(context, index) as never)?.execute(context) ?? false;
const marks = (context: EditContext) =>
  context.score.masterBars.map((_, i) => barMarks.marksOf(barAt(context, i)));
const meters = (context: EditContext) =>
  marks(context).map(({ meter }) => `${meter.numerator}/${meter.denominator}`);

/** En qué orden suenan, contados desde 1. */
function played({ score }: EditContext): number[] {
  const file = new alphaTab.midi.MidiFile();
  const generator = new alphaTab.midi.MidiFileGenerator(
    score,
    settings,
    new alphaTab.midi.AlphaSynthMidiFileHandler(file),
  );
  generator.generate();
  return generator.tickLookup.masterBars.map(({ masterBar }) => masterBar.index + 1);
}

test('a meter reaches the next change, moves what follows and is saved', () => {
  const context = read();
  const { score } = context;
  run(context, 1, (bar) => barMarks.setMeter(bar, { numerator: 3, denominator: 4 }));
  run(context, 4, (bar) => barMarks.setMeter(bar, { numerator: 7, denominator: 8 }));
  expect(meters(context)).toEqual(['4/4', '3/4', '3/4', '3/4', '7/8', '7/8']);
  run(context, 2, (bar) => barMarks.setMeter(bar, { numerator: 6, denominator: 8 }));
  expect(meters(context)).toEqual(['4/4', '3/4', '6/8', '6/8', '7/8', '7/8']);
  expect(score.masterBars.map((bar) => bar.start)).toEqual([0, 3840, 6720, 9600, 12480, 15840]);
  expect(meters(reopen(context))).toEqual(meters(context));
});

test('a file with its own beaming gets the one of the new meter, only where it changed', () => {
  // Al reabrir, cada compás trae escrita su agrupación.
  const beamed = '\\beaming (8 4 4) ';
  const context = reopen(read(`${beamed}${BARS}`));
  const { masterBars } = context.score;
  const groups = () =>
    masterBars.map((_, i) => {
      const rules = masterBars.slice(0, i + 1).findLast((bar) => bar.beamingRules)?.beamingRules;
      return [...(rules?.groups.values() ?? [])][0]?.join();
    });
  expect(new Set(groups())).toEqual(new Set(['4,4']));
  for (const [meter, expected] of [
    [{ numerator: 6, denominator: 8 }, '3,3'],
    [{ numerator: 3, denominator: 4 }, '1,1,1'],
    [{ numerator: 7, denominator: 8 }, '4,3'],
    [{ numerator: 2, denominator: 2 }, '2,2'],
    [{ numerator: 11, denominator: 8 }, Array(11).fill(1).join()],
  ] as const) {
    const change = barMarks.setMeter(barAt(context, 2), meter);
    change.execute(context);
    expect(groups()).toEqual(['4,4', '4,4', expected, expected, expected, expected]);
    barMarks.setMeter(barAt(context, 4), { numerator: 4, denominator: 4 }).execute(context);
    expect(groups()[3]).toBe(expected);
    context.score.finish(settings);
    expect(meters(reopen(context))).toEqual(meters(context));
    barMarks.setMeter(barAt(context, 2), { numerator: 4, denominator: 4 }).execute(context);
    for (const bar of masterBars) bar.beamingRules = undefined;
    const [first] = masterBars;
    if (first) {
      first.beamingRules = new alphaTab.model.BeamingRules();
      first.beamingRules.groups.set(8 as unknown as alphaTab.model.Duration, [4, 4]);
    }
    context.score.finish(settings);
  }
});

test('every meter of the panel groups all of its beats', () => {
  for (const meter of METERS) {
    const context = reopen(read(`\\beaming (8 4 4) ${BARS}`));
    run(context, 0, (bar) => barMarks.setMeter(bar, meter));
    const rules = context.score.masterBars[0]?.beamingRules;
    const [figure, sizes] = [...(rules?.groups ?? [])][0] ?? [];
    const total = (sizes ?? []).reduce((sum, size) => sum + size, 0);
    expect(total / Number(figure), JSON.stringify(meter)).toBe(meter.numerator / meter.denominator);
  }
});

test('a key is written for each instrument and comes back the same', () => {
  const context = load(
    new TextEncoder().encode(`\\title "U" .
\\track "Trompeta" \\staff {score} \\instrument 56 \\displaytranspose 2 c4.1 | c4.1 | c4.1
\\track "Piano" \\staff {score} \\instrument 0 c4.1 | c4.1 | c4.1`),
  );
  // El archivo trae la misma armadura escrita para los dos: así no suenan en la misma tonalidad.
  run(context, 0, (bar) => barMarks.setKey(bar, { fifths: 0, minor: false }));
  for (const fifths of ALL_FIFTHS)
    for (const minor of [false, true]) {
      run(context, 1, (bar) => barMarks.setKey(bar, { fifths, minor }));
      const written = [0, 1].map((track) => barAt(context, 1, track).keySignature);
      expect(written[1]).toBe(fifths);
      const again = reopen(context);
      // Seis sostenidos o seis bemoles suenan igual: el archivo elige uno.
      const sound = (value = 0) => ((value % 12) + 12) % 12;
      expect(sound(barAt(again, 1, 0).keySignature)).toBe(sound(written[0]));
      expect(sound(barAt(again, 1, 1).keySignature)).toBe(sound(fifths));
      expect(barMarks.marksOf(barAt(again, 2)).key.minor).toBe(minor);
      expect(barAt(again, 0, 1).keySignature).toBe(0);
    }
});

test('keys are named as they are written', () => {
  const names = (minor: boolean) => ALL_FIFTHS.map((fifths) => keyLabel({ fifths, minor }, false));
  expect(names(false).map((name) => name.split(' ')[0])).toEqual(
    'C♭ G♭ D♭ A♭ E♭ B♭ F C G D A E B F♯ C♯'.split(' '),
  );
  expect(names(true).map((name) => name.split(' ')[0])).toEqual(
    'A♭ E♭ B♭ F C G D A E B F♯ C♯ G♯ D♯ A♯'.split(' '),
  );
  expect(keyLabel({ fifths: -2, minor: true }, true)).toBe('Sol menor');
  expect([0, 1, -1, 3, -4].map(accidentalsText)).toEqual([
    'sin alteraciones',
    '1 sostenido',
    '1 bemol',
    '3 sostenidos',
    '4 bemoles',
  ]);
  // Una trompeta en Si♭ lee dos sostenidos más.
  expect([writtenFifths(0, -2), writtenFifths(-3, -2), writtenFifths(4, 12)]).toEqual([2, -1, 4]);
});

test('a tempo lasts until the next one, and going back to the old one removes it', () => {
  const context = read();
  const tempos = (of = context) => marks(of).map(({ tempo }) => tempo);
  run(context, 2, (bar) => barMarks.setTempo(bar, 140));
  run(context, 4, (bar) => barMarks.setTempo(bar, 90));
  expect(tempos()).toEqual([100, 100, 140, 140, 90, 90]);
  expect(tempos(reopen(context))).toEqual(tempos());
  run(context, 0, (bar) => barMarks.setTempo(bar, 80));
  expect([context.score.tempo, ...tempos()]).toEqual([80, 80, 80, 140, 140, 90, 90]);
  run(context, 2, barMarks.dropTempo);
  expect(tempos()).toEqual([80, 80, 80, 80, 90, 90]);
  run(context, 4, (bar) => barMarks.setTempo(bar, 80));
  expect(marks(context).map(({ tempoHere }) => tempoHere)).toEqual([
    true,
    false,
    false,
    false,
    false,
    false,
  ]);
  expect(run(context, 0, barMarks.dropTempo)).toBe(false);
});

test('swing lasts until the next change and is saved', () => {
  const context = read();
  run(context, 1, (bar) => barMarks.setFeel(bar, 2));
  run(context, 3, (bar) => barMarks.setFeel(bar, 0));
  const feels = (of: EditContext) => marks(of).map(({ feel }) => feel);
  expect(feels(context)).toEqual([0, 2, 2, 0, 0, 0]);
  expect(feels(reopen(context))).toEqual(feels(context));
});

test('repeats and endings play in order, also after saving', () => {
  const context = read();
  run(context, 1, barMarks.toggleRepeatStart);
  expect(marks(context)[1]?.unclosed).toBe(true);
  run(context, 3, (bar) => barMarks.setRepeats(bar, 2));
  expect(marks(context)[3]).toMatchObject({ repeats: 2, repeatFrom: 1, unclosed: false });
  expect(played(context)).toEqual([1, 2, 3, 4, 2, 3, 4, 5, 6]);
  // El corchete del primer final llega solo hasta donde se repite; el del segundo queda en su compás.
  run(context, 2, (bar) => barMarks.toggleEnding(bar, 1));
  run(context, 4, (bar) => barMarks.toggleEnding(bar, 2));
  expect(marks(context).map(({ endings }) => endings.join())).toEqual(['', '', '1', '1', '2', '']);
  expect(played(context)).toEqual([1, 2, 3, 4, 2, 5, 6]);
  const again = reopen(context);
  expect(marks(again)).toEqual(marks(context));
  expect(played(again)).toEqual(played(context));
  run(context, 3, (bar) => barMarks.toggleEnding(bar, 2));
  expect(marks(context).map(({ endings }) => endings.join())).toEqual([
    '',
    '',
    '1,2',
    '1,2',
    '2',
    '',
  ]);
  run(context, 3, (bar) => barMarks.setRepeats(bar, 0));
  expect(marks(context)[1]?.unclosed).toBe(true);
});

test('three times, and a repeat without a start goes back to the first bar', () => {
  const context = read();
  run(context, 1, (bar) => barMarks.setRepeats(bar, 3));
  expect(marks(context)[1]?.repeatFrom).toBe(0);
  expect(played(context)).toEqual([1, 2, 1, 2, 1, 2, 3, 4, 5, 6]);
});

test('removing the first or the last bar of a repeat keeps it', () => {
  const context = read();
  run(context, 1, barMarks.toggleRepeatStart);
  run(context, 3, (bar) => barMarks.setRepeats(bar, 2));
  run(context, 1, removeBar);
  expect(played(context)).toEqual([1, 2, 3, 2, 3, 4, 5]);
  run(context, 2, removeBar);
  expect(played(context)).toEqual([1, 2, 2, 3, 4]);
  run(context, 1, removeBar);
  expect(played(context)).toEqual([1, 2, 3]);
});
