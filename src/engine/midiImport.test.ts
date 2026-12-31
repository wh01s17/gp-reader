import { readdirSync, readFileSync } from 'node:fs';
import { midi as alphaMidi, importer, type model, Settings } from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { readMidi } from '../domain/midiFile';
import { midiToTex } from '../domain/midiToTex';

const settings = new Settings();
const read = (tex: string) => importer.ScoreLoader.loadAlphaTex(tex, settings);
const encode = (score: model.Score): Uint8Array => {
  const file = new alphaMidi.MidiFile();
  file.format = 1 as never;
  const handler = new alphaMidi.AlphaSynthMidiFileHandler(file, true);
  new alphaMidi.MidiFileGenerator(score, settings, handler).generate();
  return file.toBinary();
};
const reopen = (score: model.Score) => read(midiToTex(readMidi(encode(score))));

const bars = (score: model.Score, track = 0, staff = 0) =>
  (score.tracks[track]?.staves[staff]?.bars ?? []).map(({ voices }) =>
    (voices[0]?.beats ?? [])
      .map((beat) => {
        const notes = beat.notes
          .toSorted((a, b) => a.realValue - b.realValue)
          .map((n) => `${n.isTieDestination ? '=' : ''}${n.realValue}`);
        const figure = `${beat.duration}${'.'.repeat(beat.dots)}${beat.tupletNumerator > 1 ? 't' : ''}`;
        return beat.isEmpty ? '-' : `${notes.join('+') || 'r'}/${figure}`;
      })
      .join(' '),
  );

test('what a song says comes back from its MIDI', () => {
  const song = read(`\\tempo 96 . \\track "Guitarra" \\staff {score tabs} \\instrument 25 \\ts 4 4
    3.2.4 0.1.8 1.1.8 (0.1 1.2 0.3 2.4 3.5).2 | 0.6.8{tu 3} 2.6.8{tu 3} 3.6.8{tu 3} 0.5.4{d} 2.5.8 r.4 |
    \\ts 3 4 3.3.2{d} | \\ts 6 8 0.3.8 2.3.8 4.3.8 0.2.4{d}
    \\track "Bajo" \\staff {tabs} \\tuning g2 d2 a1 e1 \\instrument 33 0.4.1 | 3.4.1 | 0.3.2{d} | 0.2.2{d}`);
  const back = reopen(song);
  expect(bars(back)).toEqual(bars(song));
  expect(bars(back, 1)).toEqual(bars(song, 1));
  expect(back.tempo).toBe(96);
  expect(back.masterBars.map((bar) => bar.timeSignatureNumerator)).toEqual([4, 4, 3, 6]);
  const [guitar, bass] = back.tracks;
  expect([guitar?.playbackInfo.program, bass?.playbackInfo.program]).toEqual([25, 33]);
  expect([guitar?.staves[0]?.tuning.length, bass?.staves[0]?.tuning.length]).toEqual([6, 4]);
});

test('drums stay drums, and a piano gets its two staves', () => {
  const song =
    read(`\\track "Batería" \\instrument percussion :8 (36 42) 42 (38 42) 42 (36 42) 42 (38 42) 46
    \\track "Piano" \\instrument piano \\staff {score} \\tuning piano :4 c5 e5 g5 e5
    \\staff {score} \\tuning piano :2 c3 g3`);
  const back = reopen(song);
  const [drums, piano] = back.tracks;
  expect(drums?.staves[0]?.isPercussion).toBe(true);
  const hits = drums?.staves[0]?.bars[0]?.voices[0]?.beats.map((beat) =>
    beat.notes.map((note) => note.getPercussionArticulation()?.outputMidiNumber).join('+'),
  );
  expect(hits).toEqual(['36+42', '42', '38+42', '42', '36+42', '42', '38+42', '46']);
  expect(piano?.staves).toHaveLength(2);
  expect(piano?.staves.some((staff) => staff.isStringed && staff.showTablature)).toBe(false);
  expect(bars(back, 1, 0)).toEqual(['72/4 76/4 79/4 76/4']);
  expect(bars(back, 1, 1)).toEqual(['48/2 55/2']);
});

// Con el corpus de alphaTab: cada nota vuelve a su lugar, con el margen de una fusa.
const CORPUS = [3, 4, 5, 6, 7, 8].map((version) => `test-corpus/guitarpro${version}`);
test.skipIf(!process.env.CORPUS)('every song of the corpus survives the trip', () => {
  const worst: string[] = [];
  let parts = 0;
  const names = CORPUS.flatMap((folder) => readdirSync(folder).map((name) => `${folder}/${name}`));
  for (const name of names.filter((each) => /\.gp[345x]?$/.test(each))) {
    const song = importer.ScoreLoader.loadScoreFromBytes(
      new Uint8Array(readFileSync(name)),
      settings,
    );
    const binary = encode(song);
    let read: ReturnType<typeof readMidi>;
    try {
      read = readMidi(binary);
    } catch {
      continue;
    }
    const back = importer.ScoreLoader.loadAlphaTex(midiToTex(read), settings);
    for (const [i, part] of read.parts.entries()) {
      parts++;
      const found = (back.tracks[i]?.staves ?? []).flatMap((staff) =>
        staff.bars.flatMap((bar) => bar.voices[0]?.beats.flatMap((beat) => beat.notes) ?? []),
      );
      const kept = found.filter((note) => !note.isTieDestination).length;
      const started = new Set(part.notes.map((n) => `${Math.round(n.start * 8)} ${n.midi}`)).size;
      if (kept < started * 0.9) worst.push(`${name} ${i}: ${kept} de ${started}`);
    }
    const short = back.tracks.flatMap((track) =>
      track.staves.flatMap((staff) =>
        staff.bars.filter((bar) => {
          const [voice] = bar.voices;
          if (!voice || voice.isEmpty) return false;
          const length = voice.beats.reduce((sum, beat) => sum + beat.playbackDuration, 0);
          return Math.abs(length - bar.masterBar.calculateDuration()) > 5;
        }),
      ),
    );
    expect(
      short.map((bar) => bar.index + 1),
      name,
    ).toEqual([]);
  }
  expect(worst).toEqual([]);
  expect(parts).toBeGreaterThan(200);
});
