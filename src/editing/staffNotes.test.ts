import { existsSync, readdirSync, readFileSync } from 'node:fs';
import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { QUARTER } from '../domain/editing';
import { spellingName } from '../domain/staff';
import { toGp } from '../engine/saveGp';
import * as commands from './commands';
import * as staffNotes from './staffNotes';

const settings = new alphaTab.Settings();
settings.core.engine = 'svg';
settings.core.enableLazyLoading = false;
settings.core.includeNoteBounds = true;
const load = (bytes: Uint8Array) =>
  alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, settings);
const read = (tex: string) => ({
  score: load(new TextEncoder().encode(`.\n${tex}`)),
  settings,
});
const voiceOf = (score: alphaTab.model.Score, bar = 0, track = 0, staff = 0) => {
  const voice = score.tracks[track]?.staves[staff]?.bars[bar]?.voices[0];
  if (!voice) throw new Error('Sin compás');
  return voice;
};
const names = (voice: alphaTab.model.Voice) =>
  voice.beats.map((beat) =>
    beat.notes.map((note) => spellingName(staffNotes.spellingOf(note), false)).join('+'),
  );

/** Las notas que alphaTab dibuja en otra línea que la calculada. */
function misplaced(score: alphaTab.model.Score): { wrong: string[]; seen: number } {
  const wrong: string[] = [];
  let seen = 0;
  for (const track of score.tracks)
    for (const staff of track.staves) staff.showStandardNotation = !staff.isPercussion;
  const renderer = new alphaTab.rendering.ScoreRenderer(settings);
  renderer.width = 1200;
  renderer.error.on((error) => wrong.push(String(error)));
  renderer.renderScore(
    score,
    score.tracks.map((track) => track.index),
  );
  for (const system of renderer.boundsLookup?.staffSystems ?? [])
    for (const { bars } of system.bars)
      for (const bar of bars) {
        if (bar.staffId !== 'score' || bar.bar.staff.isPercussion) continue;
        for (const beat of bar.beats)
          for (const { note, noteHeadBounds } of beat.notes ?? []) {
            // Sin altura, barras de ritmo (siempre al centro) o cabezas de otra forma.
            if (beat.beat.slashed) continue;
            if (note.isPercussion || !note.realValue || note.style?.noteHead !== undefined)
              continue;
            const middle = noteHeadBounds.y + noteHeadBounds.h / 2;
            const drawn = Math.round((middle - bar.firstLineY) / (bar.lineSpacing / 2));
            const line = staffNotes.noteLine(note);
            seen++;
            if (drawn !== line)
              wrong.push(`compás ${bar.bar.index + 1}, ${note.displayValue}: ${drawn}, no ${line}`);
          }
      }
  return { wrong, seen };
}

const MIX = `\\track "G" \\staff {score} \\instrument 25
\\ks d 3.6 5.5 1.2 0.1 | \\ks eb 1.1 3.1 4.2 6.3 | \\ks f# 1.1 2.1 4.2 6.3 | 5.3{acc #} 5.3{acc b} 6.3{acc b} 6.3{acc n}
\\track "B" \\staff {score} \\instrument 33 \\tuning g2 d2 a1 e1
\\clef f4 0.4 3.3 2.2 5.1 | r | r | r
\\track "P" \\staff {score} \\instrument 0
c4 f#4 bb5 e3 | r | r | r
\\staff {score} \\clef f4 c3 f#2 bb3 e4 | r | r | r`;

test('every note is where alphaTab draws it', () => {
  const { wrong, seen } = misplaced(read(MIX).score);
  expect(wrong).toEqual([]);
  expect(seen).toBe(28);
});

test('a written note takes the key and the accidentals before it', () => {
  const context = read(
    '\\track "G" \\staff {score} \\instrument 25 \\ks g\n0.1 r r r | r r r r | r.1',
  );
  const { score } = context;
  const write = (index: number, line: number, alter: number | null = null, bar = 0) => {
    const voice = voiceOf(score, bar);
    const spelling = staffNotes.spellingAt(voice, index, line, alter);
    const command = staffNotes.writeSpelling(voice, index, spelling, QUARTER, true);
    expect(command?.execute(context)).toBe(true);
  };
  // Fa sostenido por la armadura; Do sostenido a mano, y después vale para el resto del compás.
  write(0, 7);
  write(1, 3, 1);
  write(2, 3);
  write(3, 5, -1);
  write(0, 3, null, 1);
  expect(names(voiceOf(score))).toEqual(['F♯', 'C♯', 'C♯', 'A♭']);
  expect(names(voiceOf(score, 1))[0]).toBe('C');
  expect(voiceOf(score).beats[0]?.notes[0]?.realValue).toBe(54);
  expect(misplaced(score).wrong).toEqual([]);
  // El nombre elegido sigue ahí después de guardar.
  expect(names(voiceOf(load(toGp(score, settings))))).toEqual(['F♯', 'C♯', 'C♯', 'A♭']);
});

test('chords use free strings, and what cannot be played is not written', () => {
  const context = read('\\track "G" \\staff {score} \\instrument 25\nr r r r');
  const voice = voiceOf(context.score);
  for (const line of [10, 8, 6]) {
    const spelling = staffNotes.spellingAt(voice, 0, line);
    staffNotes.writeSpelling(voice, 0, spelling, QUARTER, false)?.execute(context);
  }
  const [beat] = voice.beats;
  expect(names(voice)[0]).toBe('C+E+G');
  expect(new Set(beat?.notes.map((note) => note.string)).size).toBe(3);
  const low = staffNotes.spellingAt(voice, 1, 18);
  expect(staffNotes.canPlay(voice, 1, low)).toBe(false);
  expect(staffNotes.writeSpelling(voice, 1, low, QUARTER, false)).toBeNull();
});

test('a note goes up and down by semitones, also on a piano', () => {
  for (const track of ['\\instrument 25\n1.2', '\\instrument 0\nc4']) {
    const context = read(`\\track "T" \\staff {score} ${track} r r r`);
    const voice = voiceOf(context.score);
    const move = (direction: 1 | -1) => {
      const note = voice.beats[0]?.notes[0];
      if (!note) throw new Error('Sin nota');
      staffNotes.respell(note, staffNotes.semitone(note, direction))?.execute(context);
      return names(voice)[0];
    };
    expect([move(1), move(1), move(-1), move(-1), move(-1)]).toEqual(['C♯', 'D', 'D♭', 'C', 'B']);
  }
});

test('a piano note is tied to the one before', () => {
  const context = read('\\track "P" \\staff {score} \\instrument 0\nc4 r r r');
  const voice = voiceOf(context.score);
  const origin = voice.beats[0]?.notes[0];
  expect(commands.tieTo(voice, 1, undefined, origin, QUARTER)?.execute(context)).toBe(true);
  const tied = voice.beats[1]?.notes[0];
  expect([tied?.isTieDestination, tied?.tieOrigin === origin]).toEqual([true, true]);
});

const CORPUS = 'test-corpus';
test.skipIf(!process.env.CORPUS || !existsSync(CORPUS))(
  'notes of the corpus are where alphaTab draws them',
  () => {
    const files = readdirSync(CORPUS, { recursive: true, encoding: 'utf8' }).filter((name) =>
      /\.(gp\w?|musicxml|xml|mxl)$/.test(name),
    );
    const problems: string[] = [];
    let total = 0;
    for (const file of files) {
      let score: alphaTab.model.Score;
      try {
        score = load(new Uint8Array(readFileSync(`${CORPUS}/${file}`)));
      } catch {
        continue;
      }
      if (score.masterBars.length * score.tracks.length > 120) continue;
      const { wrong, seen } = misplaced(score);
      total += seen;
      if (wrong.length) problems.push(`${file}: ${wrong.length} de ${seen}, ${wrong[0]}`);
    }
    console.info(`${total} notas revisadas en ${files.length} archivos`);
    expect(problems).toEqual([]);
  },
  120_000,
);
