import { readdirSync, readFileSync } from 'node:fs';
import { importer, midi, type model, Settings } from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { excerpt } from './excerpt';

const settings = new Settings();
const HEAD = '\\tempo 100\n.\n\\track "Guitarra" \\staff {score tabs} \\instrument 29\n';

function read(tex: string): model.Score {
  return importer.ScoreLoader.loadScoreFromBytes(new TextEncoder().encode(HEAD + tex), settings);
}
const cut = (tex: string, first: number, last: number) =>
  excerpt(read(tex), { start: first - 1, end: last - 1 }, settings);

const barsOf = (score: model.Score) => score.tracks[0]?.staves[0]?.bars ?? [];
const beatsOf = (score: model.Score) => barsOf(score).flatMap((bar) => bar.voices[0]?.beats ?? []);
const fretsOf = (score: model.Score) =>
  beatsOf(score).map((beat) => beat.notes.map((note) => note.fret).join('+'));

/** Los compases en el orden en que suenan, y el tempo con que empieza. */
function played(score: model.Score) {
  const file = new midi.MidiFile();
  const generator = new midi.MidiFileGenerator(
    score,
    settings,
    new midi.AlphaSynthMidiFileHandler(file),
  );
  generator.generate();
  return {
    bars: generator.tickLookup.masterBars.map((bar) => bar.masterBar.index + 1),
    tempo: generator.tickLookup.masterBars[0]?.tempoChanges[0]?.tempo,
  };
}

test('keeps both ends and inherits tempo, meter, key and tuning', () => {
  const song = `\\tuning d4 a3 f3 c3 g2 d2
    1.1 | \\tempo 140 \\ts 3 4 \\ks g 2.1 | 3.1 | 4.1 | \\tempo 80 5.1 | 6.1`;
  const score = cut(song, 3, 5);
  expect(fretsOf(score).filter(Boolean)).toEqual(['3', '4', '5']);
  expect(played(score)).toEqual({ bars: [1, 2, 3], tempo: 140 });
  expect(score.tempo).toBe(140);
  expect(score.masterBars.map((bar) => bar.timeSignatureNumerator)).toEqual([3, 3, 3]);
  expect(score.masterBars[2]?.tempoAutomations[0]?.value).toBe(80);
  expect(barsOf(score)[0]?.keySignature).toBe(1);
  expect(score.tracks[0]?.staves[0]?.tuning[0]).toBe(62);
});

test('a single bar works, first and last included', () => {
  for (const n of [1, 2, 3]) {
    const score = cut('1.1.1 | 2.1.1 | 3.1.1', n, n);
    expect(fretsOf(score)).toEqual([String(n)]);
    expect(played(score).bars).toEqual([1]);
  }
});

test('a note tied across the cut is played, and one tied past the end stops there', () => {
  const song = '1.1.1 | 5.1.1 | -.1.1 | -.1.1 | 7.1.1';
  const score = cut(song, 3, 3);
  const [note] = beatsOf(score)[0]?.notes ?? [];
  expect(note).toMatchObject({ fret: 5, isTieDestination: false, tieOrigin: null });
  expect(note?.tieDestination).toBeNull();
  const inside = beatsOf(cut(song, 2, 3)).map((beat) => beat.notes[0]?.isTieDestination);
  expect(inside).toEqual([false, true]);
});

test('slides and hammer-ons to a note outside lose their target', () => {
  const score = cut('1.1{h}.1 | 3.1{sl}.1 | 5.1.1', 2, 2);
  const [note] = beatsOf(score)[0]?.notes ?? [];
  expect(note?.hammerPullOrigin).toBeNull();
  expect(note?.slideTarget).toBeNull();
});

test('only repeats that fit whole are kept', () => {
  const song = '1.1.1 | \\ro 2.1.1 | 3.1.1 | \\rc 2 4.1.1 | 5.1.1';
  expect(played(read(song)).bars).toEqual([1, 2, 3, 4, 2, 3, 4, 5]);
  expect(played(cut(song, 2, 4)).bars).toEqual([1, 2, 3, 1, 2, 3]);
  expect(played(cut(song, 1, 5)).bars).toEqual([1, 2, 3, 4, 2, 3, 4, 5]);
  expect(played(cut(song, 3, 5)).bars).toEqual([1, 2, 3]);
  expect(played(cut(song, 1, 3)).bars).toEqual([1, 2, 3]);
});

test('an alternate ending on its own is played', () => {
  const song = '\\ro 1.1.1 | \\ae 1 \\rc 2 2.1.1 | \\ae 2 3.1.1 | 4.1.1';
  expect(played(cut(song, 3, 4)).bars).toEqual([1, 2]);
  expect(played(cut(song, 2, 3)).bars).toEqual([1, 2]);
});

test('jumps never leave the excerpt', () => {
  const song = '1.1.1 | \\jump segno 2.1.1 | 3.1.1 | \\jump dalsegno 4.1.1 | 5.1.1';
  expect(played(cut(song, 3, 5)).bars).toEqual([1, 2, 3]);
});

test('bars printed as a repeat of an earlier one bring its notes', () => {
  const song = '1.1.1 | \\simile simple r.1 | \\simile simple r.1 | \\simile none 4.1.1';
  expect(fretsOf(cut(song, 3, 4))).toEqual(['1', '4']);
  expect(fretsOf(cut(song, 2, 4)).at(0)).toBe('1');
});

test('the instrument in use at that point is the one that starts', () => {
  const song = '1.1.1 | 2.1{instrument 33}.1 | 3.1.1';
  const program = cut(song, 3, 3).tracks[0]?.playbackInfo.program;
  const before = read(song);
  const change = beatsOf(before)[1]?.automations[0]?.value;
  expect(change).toBeDefined();
  expect(program).toBe(change);
});

test('the lyrics stay on their notes', () => {
  const song = '\\lyrics "uno dos tres cuatro"\n1.1.1 | 2.1.1 | 3.1.1 | 4.1.1';
  expect(beatsOf(cut(song, 3, 4)).map((beat) => beat.lyrics?.[0])).toEqual(['tres', 'cuatro']);
});

test('a short excerpt of a song that carried the alphaTab logo credits it instead', () => {
  const song = Array.from({ length: 12 }, () => '1.1.1').join(' | ');
  expect(cut(song, 1, 4).copyright).toContain('alphaTab');
  expect(cut(song, 1, 11).copyright).toBe('');
  expect(cut('1.1.1 | 2.1.1', 1, 1).copyright).toBe('');
});

// Con `node tools/fetch-corpus.mjs` ya hecho, prueba cortes en archivos reales.
test.runIf(process.env.CORPUS)(
  'any cut of the corpus plays only its own bars',
  () => {
    const failed: string[] = [];
    for (const folder of readdirSync('test-corpus').filter((name) => name !== 'corrupt'))
      for (const name of readdirSync(`test-corpus/${folder}`)) {
        const load = () =>
          importer.ScoreLoader.loadScoreFromBytes(
            new Uint8Array(readFileSync(`test-corpus/${folder}/${name}`)),
            settings,
          );
        const last = load().masterBars.length - 1;
        const middle = last >> 1;
        for (const range of [
          { start: middle, end: middle },
          { start: middle, end: last },
          { start: Math.min(1, last), end: Math.max(1, middle) },
        ]) {
          if (range.end > last) continue;
          const label = `${name} ${range.start}-${range.end}`;
          try {
            const source = load();
            const notes = (score: model.Score, from: number, to: number) =>
              score.tracks.flatMap((track) =>
                track.staves.flatMap((staff) =>
                  staff.bars
                    .slice(from, to + 1)
                    .flatMap((bar) =>
                      bar.simileMark
                        ? []
                        : bar.voices.flatMap((voice) =>
                            voice.beats.flatMap((beat) => beat.notes.map((note) => note.realValue)),
                          ),
                    ),
                ),
              );
            const hasSimile = source.tracks.some((track) =>
              track.staves.some((staff) => staff.bars.some((bar) => bar.simileMark)),
            );
            const expected = notes(source, range.start, range.end).join();
            const tempo = source.masterBars
              .slice(0, range.start + 1)
              .flatMap((bar, i) =>
                bar.tempoAutomations.filter((t) => i < range.start || t.ratioPosition === 0),
              )
              .at(-1)?.value;
            const score = excerpt(source, range, settings);
            if (!hasSimile && notes(score, 0, last).join() !== expected)
              failed.push(`${label}: notas`);
            const result = played(score);
            if (result.bars.length === 0) failed.push(`${label}: no suena`);
            if (tempo !== undefined && result.tempo !== tempo)
              failed.push(`${label}: tempo ${result.tempo}, no ${tempo}`);
          } catch (error) {
            failed.push(`${label}: ${error}`);
          }
        }
      }
    expect(failed).toEqual([]);
  },
  300_000,
);
