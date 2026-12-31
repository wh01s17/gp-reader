import { existsSync, readdirSync, readFileSync } from 'node:fs';
import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { QUARTER } from '../domain/editing';
import type { EditContext } from '../engine/editable';
import { CommandBus } from './commandBus';
import * as commands from './commands';

const settings = new alphaTab.Settings();
const HEAD = '\\tempo 100\n.\n\\track "Guitarra" \\staff {score tabs} \\instrument 29\n';
type Command = commands.ScoreCommand | null;

function read(data: string | Uint8Array): EditContext {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(HEAD + data) : data;
  return { score: alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, settings), settings };
}
const json = ({ score }: EditContext) => alphaTab.model.JsonConverter.scoreToJson(score);

const staffOf = ({ score }: EditContext, track = 0) => {
  const staff = score.tracks[track]?.staves[0];
  if (!staff) throw new Error('Sin pentagrama');
  return staff;
};
const voiceOf = (context: EditContext, bar: number, track = 0) => {
  const voice = staffOf(context, track).bars[bar]?.voices[0];
  if (!voice) throw new Error('Sin compás');
  return voice;
};
/** Los tiempos de un compás: trastes de grave a agudo, `r` silencio, `=` ligada, y su figura. */
const written = (context: EditContext, bar: number) =>
  voiceOf(context, bar)
    .beats.map((beat) => {
      const notes = beat.notes.map((n) => `${n.isTieDestination ? '=' : ''}${n.fret}`).join('+');
      return `${beat.isEmpty ? '_' : notes || 'r'}.${beat.duration}${'d'.repeat(beat.dots)}`;
    })
    .join(' ');

const SONG = `:8 5.3{h} 7.3 5.4{sl} 7.4 r 5.5{lr} -.5 r | :4 3.3 -.3 {tu 3} 5.3 {tu 3} 7.3 {tu 3} 8.3 |
  5.4{gr} 7.4{pm} (5.2 5.3) 7.3{b (0 4)} | -.3 r r r`;
const EIGHTH = { ...QUARTER, duration: 8 } as const;

/** Todos los comandos sobre un tiempo cualquiera. */
function everyCommand(context: EditContext, bar: number, index: number, track = 0): Command[] {
  const voice = voiceOf(context, bar, track);
  const beat = voice.beats[index];
  const note = beat?.notes[0];
  const strings = staffOf(context, track).tuning.length;
  const string = note?.isStringed ? strings - note.string + 1 : 1;
  const stringed = strings > 0 && !staffOf(context, track).isPercussion;
  return [
    stringed ? commands.writeFret(voice, index, string, 9, EIGHTH) : null,
    stringed ? commands.writeFret(voice, index, strings, 0, EIGHTH) : null,
    stringed ? commands.toggleTie(voice, index, string, EIGHTH) : null,
    commands.writeRest(voice, index, EIGHTH),
    commands.insertBeat(voice, index, EIGHTH),
    note ? commands.removeNote(note) : null,
    note?.isStringed ? commands.moveToString(note, string + 1) : null,
    note?.isStringed ? commands.moveToString(note, string - 1) : null,
    beat ? commands.changeValue(beat, { duration: 16, dots: 1, triplet: false }) : null,
    beat ? commands.changeValue(beat, { duration: 8, dots: 0, triplet: true }) : null,
    beat ? commands.removeBeat(beat) : null,
  ];
}

test('every command undone leaves the document as it was, and redone gives the same', () => {
  const context = read(SONG);
  const before = json(context);
  let tried = 0;
  for (let bar = 0; bar < 4; bar++)
    for (let index = 0; index <= voiceOf(context, bar).beats.length; index++)
      for (const command of everyCommand(context, bar, index)) {
        if (!command?.execute(context)) continue;
        tried++;
        const after = json(context);
        const where = `${command.label}, compás ${bar + 1}, tiempo ${index + 1}`;
        expect(after, where).not.toBe(before);
        command.undo(context);
        expect(json(context), where).toBe(before);
        command.execute(context);
        expect(json(context), where).toBe(after);
        command.undo(context);
        expect(json(context), where).toBe(before);
      }
  expect(tried).toBeGreaterThan(150);
});

test('a long chain of commands goes back step by step', () => {
  const context = read(SONG);
  const bus = new CommandBus<EditContext>();
  const states = [json(context)];
  for (let step = 0; step < 60; step++) {
    const bar = step % 4;
    const options = everyCommand(
      context,
      bar,
      (step * 7) % (voiceOf(context, bar).beats.length + 1),
    );
    const command = options[(step * 5) % options.length];
    if (command && bus.run(command, context)) states.push(json(context));
  }
  expect(states.length).toBeGreaterThan(30);
  const last = states.at(-1);
  for (const state of states.slice(0, -1).toReversed()) {
    bus.undo(context);
    expect(json(context)).toBe(state);
  }
  expect(bus.undo(context)).toBe(false);
  while (bus.redo(context));
  expect(json(context)).toBe(last);
});

test('writes notes, chords, rests and ties in an empty bar', () => {
  const context = read('r.1 | 5.3.4 r r r');
  const voice = voiceOf(context, 0);
  const run = (command: Command) => expect(command?.execute(context)).toBe(true);
  run(commands.removeBeat(voice.beats[0] as alphaTab.model.Beat));
  expect(written(context, 0)).toBe('_.4');
  run(commands.writeFret(voice, 0, 3, 5, EIGHTH));
  run(commands.writeFret(voice, 0, 2, 7, EIGHTH));
  run(commands.toggleTie(voice, 1, 3, EIGHTH));
  run(commands.writeRest(voice, 2, QUARTER));
  expect(written(context, 0)).toBe('5+7.8 =5.8 r.4');
  // Lo ligado sigue a la nota de la que viene.
  run(commands.writeFret(voice, 0, 3, 9, EIGHTH));
  expect(written(context, 0)).toBe('9+7.8 =9.8 r.4');
  run(commands.toggleTie(voice, 1, 3, EIGHTH));
  expect(written(context, 0)).toBe('9+7.8 9.8 r.4');
});

test('a tie with nothing before it is not written', () => {
  const context = read('r r r r');
  expect(commands.toggleTie(voiceOf(context, 0), 0, 1, QUARTER)).toBeNull();
});

test('a hammer-on follows the note that is next now', () => {
  const context = read(':4 5.3{h} 7.3 r r');
  const voice = voiceOf(context, 0);
  const first = voice.beats[0]?.notes[0];
  commands.insertBeat(voice, 1, QUARTER).execute(context);
  expect(first?.hammerPullDestination).toBeNull();
  commands.writeFret(voice, 1, 3, 8, QUARTER).execute(context);
  expect(first?.hammerPullDestination?.fret).toBe(8);
});

test('moving to another string keeps the pitch and never lands on a taken one', () => {
  const context = read('(5.3 6.2) r r r');
  const [low] = voiceOf(context, 0).beats[0]?.notes ?? [];
  if (!low) throw new Error('Sin nota');
  const pitch = low.realValue;
  expect(commands.moveToString(low, 2)).toBeNull();
  commands.moveToString(low, 4)?.execute(context);
  expect([low.fret, low.realValue]).toEqual([10, pitch]);
});

test('joined commands are undone together', () => {
  const context = read('r r r r');
  const before = json(context);
  const bus = new CommandBus<EditContext>();
  const voice = voiceOf(context, 0);
  bus.run(commands.writeFret(voice, 0, 1, 1, QUARTER), context);
  bus.run(commands.writeFret(voice, 0, 1, 12, QUARTER), context, true);
  expect(bus.undoLabel).toBe('Escribir nota');
  bus.undo(context);
  expect(json(context)).toBe(before);
  expect(bus.undoLabel).toBeNull();
  bus.redo(context);
  expect(written(context, 0)).toBe('12.4 r.4 r.4 r.4');
});

test('typing the same fret again is not a change', () => {
  const context = read('5.3 r r r');
  expect(commands.writeFret(voiceOf(context, 0), 0, 3, 5, QUARTER).execute(context)).toBe(false);
});

const TARGET = Number(process.env.TARGET ?? 90);
const LONG = 'test-corpus/guitarpro5/canon.gp5';
test.runIf(process.env.CORPUS && existsSync(LONG))('a long song is edited in time', () => {
  const context = read(new Uint8Array(readFileSync(LONG)));
  const times: number[] = [];
  for (let bar = 20; bar < 40; bar++) {
    const start = performance.now();
    commands.writeFret(voiceOf(context, bar), 0, 1, 7, QUARTER).execute(context);
    times.push(performance.now() - start);
  }
  const middle = times.sort((a, b) => a - b)[10] ?? 0;
  expect(middle, 'ms por cambio').toBeLessThan(TARGET);
});

/** En cada archivo, unos pocos comandos en el compás del medio: distintos en cada uno. */
test.runIf(process.env.CORPUS)(
  'commands can be undone in every file of the corpus',
  () => {
    const failed: string[] = [];
    let tried = 0;
    const folders = readdirSync('test-corpus').filter((name) => name !== 'corrupt');
    folders.forEach((folder) => {
      readdirSync(`test-corpus/${folder}`).forEach((name, i) => {
        const context = read(new Uint8Array(readFileSync(`test-corpus/${folder}/${name}`)));
        const { tracks, masterBars } = context.score;
        const track = Math.max(
          0,
          tracks.findIndex((t) => t.staves[0]?.isStringed && !t.isPercussion),
        );
        const bar = masterBars.length >> 1;
        const before = json(context);
        const options = everyCommand(context, bar, i % 3, track).filter((c) => c !== null);
        for (let n = 0; n < 4; n++) {
          const command = options[(i + n * 3) % options.length];
          try {
            if (!command?.execute(context)) continue;
            tried++;
            command.undo(context);
            if (json(context) !== before) failed.push(`${folder}/${name}: ${command.label}`);
          } catch (error) {
            failed.push(`${folder}/${name}: ${command?.label}: ${error}`);
          }
        }
      });
    });
    expect(tried).toBeGreaterThan(500);
    expect(failed).toEqual([]);
  },
  300_000,
);
