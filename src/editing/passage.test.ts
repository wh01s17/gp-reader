import * as alphaTab from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { transposeChordName } from '../domain/chords';
import type { EditContext } from '../engine/editable';
import { wrongBars } from '../engine/fill';
import { toGp } from '../engine/saveGp';
import { copyBeats, pasteBeats, restsFor } from './beatClip';
import type { Clip } from './clipboard';
import type { ScoreCommand } from './commands';
import { dynamicOn, effectsAt, toggleEffect } from './effects';
import { beatsBetween, removeBeats, silence, transpose, transposeSong } from './passage';
import { beatsOf } from './reading';

const settings = new alphaTab.Settings();
const load = (bytes: Uint8Array): EditContext => ({
  score: alphaTab.importer.ScoreLoader.loadScoreFromBytes(bytes, settings),
  settings,
});
const read = (tex: string) => load(new TextEncoder().encode(`\\title "U" .\n${tex}`));
const json = ({ score }: EditContext) => alphaTab.model.JsonConverter.scoreToJson(score);
const staffOf = ({ score }: EditContext, track = 0) => {
  const staff = score.tracks[track]?.staves[0];
  if (!staff) throw new Error('Sin pentagrama');
  return staff;
};
const voiceOf = (context: EditContext, bar: number, track = 0) => {
  const voice = staffOf(context, track).bars[bar]?.voices[0];
  if (!voice) throw new Error('Sin voz');
  return voice;
};
const between = (context: EditContext, from: [number, number], to: [number, number], track = 0) =>
  beatsBetween(staffOf(context, track), 0, {
    from: { bar: from[0], beat: from[1] },
    to: { bar: to[0], beat: to[1] },
  });
const written = (context: EditContext, track = 0) =>
  staffOf(context, track).bars.map((bar) =>
    (bar.voices[0]?.beats ?? [])
      .map((beat) => {
        const notes = beat.notes.map((note) => `${note.isTieDestination ? '=' : ''}${note.fret}`);
        return `${beat.isEmpty ? '-' : notes.join('+') || 'r'}/${beat.duration}`;
      })
      .join(' '),
  );
const pitches = (context: EditContext, track = 0) =>
  beatsOf(staffOf(context, track).bars).flatMap((beat) => beat.notes.map((n) => n.realValue));

function run(context: EditContext, command: ScoreCommand | null | undefined): void {
  const before = json(context);
  expect(command?.execute(context)).toBe(true);
  const after = json(context);
  command?.undo(context);
  expect(json(context)).toBe(before);
  command?.execute(context);
  expect(json(context)).toBe(after);
  // El archivo guardado dice lo mismo.
  expect(written(load(toGp(context.score, settings)))).toEqual(written(context));
}

const GUITAR = '\\track "Guitarra" \\staff {score tabs} \\instrument 25\n';
const RIFF = `${GUITAR}:4 0.6 3.6 5.6 r | (2.4 2.5 0.6).2 5.3.4 -.3 | r.1`;

test('a passage moves by semitones on its strings, and what it leaves behind is let go', () => {
  const context = read(RIFF);
  const before = pitches(context);
  run(context, transpose(between(context, [0, 1], [1, 1]), 2));
  expect(written(context)).toEqual(['0/4 5/4 7/4 r/4', '4+4+2/2 7/4 5/4', 'r/1']);
  expect(pitches(context)).toEqual(before.map((midi, i) => (i && i < 7 ? midi + 2 : midi)));
  // Al aire no hay nada más abajo en esa cuerda: pasa a otra o cambia de octava.
  run(context, transpose(between(context, [0, 0], [0, 0]), -1));
  expect(pitches(context)[0]).toBe((before[0] ?? 0) + 11);
});

test('transposing everything also moves the key and the chord names, not the drums', () => {
  const context = read(
    `${GUITAR}\\ks g \\chord ("G" 3 3 0 0 2 3) :4 3.6{ch "G"} 0.4 0.3 0.2\n\\track "Batería" \\staff {score} \\instrument percussion :4 36 38 36 38`,
  );
  const before = pitches(context);
  const drums = beatsOf(staffOf(context, 1).bars).map((b) => b.notes[0]?.percussionArticulation);
  run(context, transposeSong(voiceOf(context, 0).bar, 2));
  expect(pitches(context)).toEqual(before.map((midi) => midi + 2));
  expect(voiceOf(context, 0).bar.keySignature).toBe(3);
  const { chord } = voiceOf(context, 0).beats[0] ?? {};
  expect([chord?.name, chord?.showDiagram]).toEqual(['A', false]);
  expect(beatsOf(staffOf(context, 1).bars).map((b) => b.notes[0]?.percussionArticulation)).toEqual(
    drums,
  );
  expect(transpose(beatsOf(staffOf(context, 1).bars), 1)).toBeNull();
});

test('chord names move with their bass, and other texts stay', () => {
  expect(transposeChordName('Am7/G', 2, false)).toBe('Bm7/A');
  expect(transposeChordName('Bb', 1, false)).toBe('B');
  expect(transposeChordName('F#m7b5', -1, true)).toBe('Fm7b5');
  expect(transposeChordName('C', 3, true)).toBe('Eb');
  expect(transposeChordName('N.C.', 3, true)).toBe('N.C.');
});

test('several beats become rests or go away', () => {
  const context = read(RIFF);
  run(context, silence(between(context, [0, 1], [0, 2])));
  expect(written(context)[0]).toBe('0/4 r/4 r/4 r/4');
  run(context, removeBeats(between(context, [0, 2], [1, 0])));
  expect(written(context).slice(0, 2)).toEqual(['0/4 r/4', '5/4 =5/4']);
  run(context, removeBeats(between(context, [1, 0], [1, 9])));
  expect(written(context)[1]).toBe('-/4');
  expect(silence([])).toBeNull();
});

test('an effect goes on every beat that admits it, and comes off only when all have it', () => {
  const context = read(`${GUITAR}:4 5.3{pm} r 7.3 4.3`);
  const beats = between(context, [0, 0], [0, 3]);
  expect(effectsAt(beats, undefined).on).toEqual([]);
  run(context, toggleEffect(beats, undefined, 'palmMute'));
  expect(effectsAt(beats, undefined).on).toEqual(['palmMute']);
  // En el traste 4 hay armónico; en el 8 no.
  run(context, toggleEffect(beats, undefined, 'palmMute'));
  expect(beats.flatMap((beat) => beat.notes).some((note) => note.isPalmMute)).toBe(false);
});

test('a dynamic on some beats does not reach the ones after', () => {
  const context = read(`${GUITAR}:4 5.3 5.3 5.3 5.3`);
  run(context, dynamicOn(between(context, [0, 1], [0, 2]), 1));
  expect(voiceOf(context, 0).beats.map((beat) => beat.dynamics)).toEqual([5, 1, 1, 5]);
});

const copy = (context: EditContext, from: [number, number], to: [number, number]): Clip => {
  const clip = copyBeats(context, staffOf(context), 0, {
    from: { bar: from[0], beat: from[1] },
    to: { bar: to[0], beat: to[1] },
  });
  if (!clip) throw new Error('Sin copia');
  return clip;
};

test('beats are pasted over the time they last, and the rest is filled with silence', () => {
  const context = read(RIFF);
  const clip = copy(context, [0, 1], [0, 2]);
  const pasted = pasteBeats(voiceOf(context, 1), 0, clip, false);
  run(context, pasted?.command);
  // Dos negras en lugar de una blanca: justo.
  expect(written(context)[1]).toBe('3/4 5/4 5/4 =5/4');
  expect(pasted?.last()?.notes[0]?.fret).toBe(5);
  const short = read(`${GUITAR}:8 7.3 8.3 r.2 r.4 | 5.3.1 | 3.3.2 5.3.2`);
  run(short, pasteBeats(voiceOf(short, 1), 0, copy(short, [0, 0], [0, 0]), false)?.command);
  expect(written(short)[1]).toBe('7/8 r/2 r/4 r/8');
  expect(wrongBars(staffOf(short))).toEqual([]);
});

test('what does not fit follows in the next bar, and the song grows', () => {
  const context = read(RIFF);
  const clip = copy(context, [0, 0], [0, 3]);
  run(context, pasteBeats(voiceOf(context, 1), 1, clip, false)?.command);
  expect(written(context).slice(1)).toEqual(['2+2+0/2 0/4 3/4', '5/4 r/4']);
  const end = pasteBeats(voiceOf(context, 2), 2, clip, false);
  run(context, end?.command);
  expect(written(context).slice(2)).toEqual(['5/4 r/4 0/4 3/4', '5/4 r/4']);
  run(context, pasteBeats(voiceOf(context, 0), 2, clip, true)?.command);
  expect(written(context).slice(0, 2)).toEqual(['0/4 3/4 5/4 r/4', '0/4 3/4 5/4 r/4']);
});

test('pasted ties, triplets and other instruments keep their sense', () => {
  const context = read(
    `${GUITAR}:4 5.3 -.3 r r | :8 5.3{tu 3} 7.3{tu 3} 8.3{tu 3} r.2 r.4 | 5.3.1\n\\track "Bajo" \\staff {score tabs} \\tuning g2 d2 a1 e1 \\instrument 33 r.1 | r.1 | r.1`,
  );
  run(context, pasteBeats(voiceOf(context, 2), 0, copy(context, [0, 1], [0, 1]), false)?.command);
  expect(written(context)[2]).toBe('5/4 r/2 r/4');
  // Una corchea de tresillo: lo que falta para la negra también es de tresillo.
  run(context, pasteBeats(voiceOf(context, 2), 0, copy(context, [1, 0], [1, 0]), false)?.command);
  expect(wrongBars(staffOf(context))).toEqual([]);
  const bass = pasteBeats(voiceOf(context, 0, 1), 0, copy(context, [1, 0], [1, 2]), false);
  run(context, bass?.command);
  const [first, second] = pitches(context, 1);
  expect((second ?? 0) - (first ?? 0)).toBe(2);
  expect(((first ?? 0) - 60) % 12).toBe(0);
});

test('rests add up to the time they fill', () => {
  const total = (ticks: number) =>
    restsFor(ticks).reduce(
      (sum, { duration, tupletNumerator }) =>
        sum + ((3840 / duration) * (tupletNumerator === 3 ? 2 : 3)) / 3,
      0,
    );
  for (const ticks of [60, 480, 1440, 2880, 3360, 320, 640, 1600]) expect(total(ticks)).toBe(ticks);
  expect(restsFor(0)).toEqual([]);
});
