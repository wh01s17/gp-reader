import { existsSync, readdirSync, readFileSync } from 'node:fs';
import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { QUARTER } from '../domain/editing';
import type { EditContext } from '../engine/editable';
import { toGp } from '../engine/saveGp';
import * as barMarks from './barMarks';
import { ensureVoice, insertBar, removeBar } from './bars';
import { nameChord, writeChord } from './chords';
import { CommandBus } from './commandBus';
import * as commands from './commands';
import { changeHit, toggleHit } from './drums';
import { dynamicOn, toggleEffect } from './effects';
import { beatsBetween, removeBeats, silence, transpose, transposeSong } from './passage';
import { writePlayed } from './played';
import { refinger } from './refinger';
import { setCapo, setProgram, setTuning } from './setup';
import * as staffNotes from './staffNotes';
import { setText, setVerse } from './words';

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
const voiceOf = (context: EditContext, bar: number, track = 0, index = 0) => {
  const voice = staffOf(context, track).bars[bar]?.voices[index];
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
function everyCommand(
  context: EditContext,
  bar: number,
  index: number,
  track = 0,
  voiceIndex = 0,
): Command[] {
  const voice = voiceOf(context, bar, track, voiceIndex);
  const beat = voice.beats[index];
  const note = beat?.notes[0];
  const strings = staffOf(context, track).tuning.length;
  const string = note?.isStringed ? strings - note.string + 1 : 1;
  const drums = staffOf(context, track).isPercussion;
  const beats = beat ? [beat] : [];
  // Desde ahí hasta el final del compás que sigue.
  const staff = staffOf(context, track);
  const passage = beatsBetween(staff, voiceIndex, {
    from: { bar, beat: index },
    to: { bar: bar + 1, beat: 99 },
  });
  const stringed = strings > 0 && !drums;
  const at = (line: number, alter: number | null) =>
    staffNotes.spellingAt(voice, index, line, alter);
  // Copian el pentagrama entero: basta con algunos tiempos.
  const onPassage = () => [
    transpose(passage, 1),
    refinger(passage),
    refinger(passage, 9),
    transpose(passage, -12),
    transposeSong(voice.bar, 3),
    removeBeats(passage),
    silence(passage),
    commands.changeValue(passage, { duration: 8 }),
    toggleEffect(passage, undefined, drums ? 'ghost' : 'staccato'),
    dynamicOn(passage, 1),
  ];
  return [
    stringed ? commands.writeFret(voice, index, string, 9, EIGHTH) : null,
    stringed ? commands.writeFret(voice, index, strings, 0, EIGHTH) : null,
    stringed ? commands.toggleTie(voice, index, string, EIGHTH) : null,
    commands.writeRest(voice, index, EIGHTH),
    commands.insertBeat(voice, index, EIGHTH),
    note ? commands.removeNote(note) : null,
    note?.isStringed ? commands.moveToString(note, string + 1) : null,
    note?.isStringed ? commands.moveToString(note, string - 1) : null,
    commands.changeValue(beats, { duration: 16, dots: 1, triplet: false }),
    commands.changeValue(beats, { duration: 8, dots: 0, triplet: true }),
    beat ? commands.removeBeat(beat) : null,
    ...(drums
      ? [
          toggleHit(voice, index, 38, EIGHTH),
          toggleHit(voice, index, 46, EIGHTH),
          toggleHit(voice, index, 64, EIGHTH),
          note ? changeHit(note, 49) : null,
          toggleEffect(beats, note, 'ghost'),
        ]
      : [
          staffNotes.writeSpelling(voice, index, at(5, null), EIGHTH, false),
          staffNotes.writeSpelling(voice, index, at(9, 1), EIGHTH, true),
          note ? staffNotes.respell(note, staffNotes.semitone(note, 1)) : null,
          note ? staffNotes.respell(note, staffNotes.semitone(note, -1)) : null,
        ]),
    ...(['grace', 'bendRelease', 'trill'] as const).map((id) => toggleEffect(beats, note, id)),
    ...(index % 3 ? [] : onPassage()),
    setText(beat, 'aquí'),
    nameChord(beat, 'F♯m7'),
    writeChord(
      voice,
      index,
      EIGHTH,
      stringed
        ? { name: 'C', frets: [0, 1, 0, 2].slice(0, strings), diagram: true }
        : { name: 'C', midis: [60, 64, 67], diagram: false },
    ),
    writePlayed(voice, index, drums ? [36, 42] : [64], EIGHTH),
    writePlayed(voice, index, drums ? [38] : [52, 59, 64], EIGHTH),
    setVerse(voice.bar, voiceIndex, 1, { text: 'can-ción nue-va', startBar: bar }),
    barMarks.setSection(voice.bar, 'Coro'),
    barMarks.setMeter(voice.bar, { numerator: 6, denominator: 8 }),
    barMarks.setKey(voice.bar, { fifths: -3, minor: true }),
    barMarks.setFeel(voice.bar, 2),
    barMarks.setTempo(voice.bar, 87),
    barMarks.toggleRepeatStart(voice.bar),
    barMarks.setRepeats(voice.bar, 3),
    barMarks.toggleEnding(voice.bar, 2),
    ...(stringed
      ? [
          setTuning(voice.bar, [62, 57, 53, 48, 43, 36], 'frets'),
          setTuning(voice.bar, [62, 57, 53, 48, 43, 36, 31], 'sound'),
          setCapo(voice.bar, 3, 'sound'),
        ]
      : []),
    setProgram(voice.bar, 26),
    insertBar(voice.bar, bar),
    insertBar(voice.bar, context.score.masterBars.length),
    removeBar(voice.bar),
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

test('a second voice is written apart, undone, and kept in the file', () => {
  const context = read(':4 0.6 0.6 0.6 0.6 | 3.6 r r r');
  expect(ensureVoice(staffOf(context), 1)).toBe(true);
  expect(ensureVoice(staffOf(context), 1)).toBe(false);
  context.score.finish(settings);
  const second = voiceOf(context, 0, 0, 1);
  const before = json(context);
  for (let index = 0; index < 4; index++)
    commands.writeFret(second, index, 1, 5 + index, QUARTER).execute(context);
  for (let index = 0; index <= 4; index++)
    for (const command of everyCommand(context, 0, index, 0, 1)) {
      const now = json(context);
      if (!command?.execute(context)) continue;
      command.undo(context);
      expect(json(context), command.label).toBe(now);
    }
  expect(json(context)).not.toBe(before);
  const saved = read(toGp(context.score, settings));
  const frets = (voice: number) =>
    voiceOf(saved, 0, 0, voice).beats.map((beat) => beat.notes[0]?.fret);
  expect([frets(0), frets(1)]).toEqual([
    [0, 0, 0, 0],
    [5, 6, 7, 8],
  ]);
});

test('a long chain of commands goes back step by step', () => {
  const context = read(SONG);
  const bus = new CommandBus<EditContext>();
  const states = [json(context)];
  for (let step = 0; step < 60; step++) {
    // Puede haber borrado alguno.
    const bar = step % context.score.masterBars.length;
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
  expect(bus.nextUndo?.label).toBe('Escribir nota');
  bus.undo(context);
  expect(json(context)).toBe(before);
  expect(bus.pristine).toBe(true);
  bus.redo(context);
  expect(written(context, 0)).toBe('12.4 r.4 r.4 r.4');
});

test('rolling back returns to the mark, also after undoing past it', () => {
  const context = read('r r r r');
  const bus = new CommandBus<EditContext>();
  const voice = voiceOf(context, 0);
  const write = (index: number, fret: number) =>
    bus.run(commands.writeFret(voice, index, 1, fret, QUARTER), context);
  write(0, 1);
  write(1, 2);
  bus.mark();
  const marked = json(context);
  expect(bus.changedSinceMark).toBe(false);
  write(2, 3);
  bus.rollback(context);
  expect(json(context)).toBe(marked);

  bus.undo(context);
  write(3, 9);
  expect(bus.changedSinceMark).toBe(true);
  bus.rollback(context);
  expect(json(context)).toBe(marked);
  expect(bus.changedSinceMark).toBe(false);
  bus.undo(context);
  bus.undo(context);
  expect(bus.pristine).toBe(true);
});

test('a long session can still be discarded whole', () => {
  const context = read('r r r r');
  const before = json(context);
  const bus = new CommandBus<EditContext>();
  const voice = voiceOf(context, 0);
  bus.mark();
  for (let i = 0; i < 520; i++) bus.run(commands.writeFret(voice, 0, 1, i % 20, QUARTER), context);
  bus.rollback(context);
  expect(json(context)).toBe(before);
});

test('a new bar is empty and like the one before, in every track', () => {
  const context = read(
    '\\ts 3 4 \\ks gmajor 5.3.4 r r | 7.3.4 r r | 8.3.4 r r\n\\track "B" \\staff {tabs} \\instrument 33 \\tuning g2 d2 a1 e1\n:1 r | r | r',
  );
  const { score } = context;
  insertBar(voiceOf(context, 0).bar, 1).execute(context);
  expect(score.masterBars.map((bar) => bar.index)).toEqual([0, 1, 2, 3]);
  expect(score.masterBars.map((bar) => bar.start)).toEqual([0, 2880, 5760, 8640]);
  expect(score.masterBars[1]?.timeSignatureNumerator).toBe(3);
  expect(staffOf(context).bars[1]?.keySignature).toBe(1);
  expect([0, 1, 2, 3].map((bar) => written(context, bar).split(' ')[0])).toEqual([
    '5.4',
    '_.4',
    '7.4',
    '8.4',
  ]);
  expect(staffOf(context, 1).bars).toHaveLength(4);
});

test('the first bar passes its tempo on, and the last one stays', () => {
  const context = read('5.3.1 | 7.3.1');
  const { score } = context;
  removeBar(voiceOf(context, 0).bar)?.execute(context);
  expect([score.masterBars.length, score.tempo, written(context, 0)]).toEqual([1, 100, '7.1']);
  expect(removeBar(voiceOf(context, 0).bar)).toBeNull();
  insertBar(voiceOf(context, 0).bar, 0).execute(context);
  expect(score.tempo).toBe(100);
  expect(score.masterBars.map((bar) => bar.tempoAutomations.length)).toEqual([1, 0]);
});

test('changing one part of the value keeps the rest', () => {
  const context = read(':8 {tu 5} 5.3 6.3 7.3 8.3 9.3 | r');
  const beat = voiceOf(context, 0).beats[0];
  if (!beat) throw new Error('Sin tiempo');
  commands.changeValue([beat], { dots: 1 })?.execute(context);
  expect([beat.duration, beat.dots, beat.tupletNumerator, beat.tupletDenominator]).toEqual([
    8, 1, 5, 4,
  ]);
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
  const bar = performance.now();
  insertBar(voiceOf(context, 30).bar, 30).execute(context);
  expect(performance.now() - bar, 'ms por compás').toBeLessThan(TARGET * 3);
  const middle = times.sort((a, b) => a - b)[10] ?? 0;
  expect(middle, 'ms por cambio').toBeLessThan(TARGET);
});

test('a slur the file takes further than the next beat survives other edits', () => {
  const context = read('5.3 7.4 9.3 5.3 | 5.3 5.3 5.3 5.3');
  const { beats } = voiceOf(context, 0);
  const [from, to] = [beats[0]?.notes[0], beats[2]?.notes[0]];
  if (!from || !to) throw new Error('Sin notas');
  from.isHammerPullOrigin = true;
  from.hammerPullDestination = to;
  context.score.finish(settings);
  const before = json(context);
  for (const command of [
    barMarks.toggleRepeatStart(voiceOf(context, 1).bar),
    commands.writeFret(voiceOf(context, 1), 0, 1, 7, QUARTER),
  ]) {
    command.execute(context);
    expect(from.hammerPullDestination).toBe(to);
    command.undo(context);
    expect(json(context)).toBe(before);
  }
  // Sin la nota a la que iba, no queda apuntando a la nada.
  commands.removeNote(to).execute(context);
  expect(from.hammerPullDestination).not.toBe(to);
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
