import { readdirSync, readFileSync } from 'node:fs';
import { importer, type model, Settings } from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { countLossyCurves, toGp } from './saveGp';
import { applyNotation, separateDrums } from './scoreView';
import { retune } from './tuning';

const settings = new Settings();
const load = (bytes: Uint8Array) => importer.ScoreLoader.loadScoreFromBytes(bytes, settings);
const read = (tex: string) => load(new TextEncoder().encode(tex));

const view = (score: model.Score) =>
  score.tracks.map(({ playbackInfo, staves }) => [
    playbackInfo.primaryChannel,
    staves.map((staff) => [staff.showTablature, staff.showStandardNotation, [...staff.tuning]]),
  ]);

test('practice settings do not reach the saved file, and stay in the app', () => {
  const drums = '\\track "D" \\instrument percussion :1 36';
  const score = read(
    `\\title "Uno" .\n\\track "G" \\staff {score tabs}\n5.3.4 r r r\n${drums}\n${drums}`,
  );
  const before = view(score);
  applyNotation(score, 'tab');
  separateDrums(score);
  const [guitar] = score.tracks;
  if (!guitar) throw new Error('Sin pista');
  retune(guitar, [62, 57, 53, 48, 43, 38]);
  score.finish(settings);
  const practice = view(score);
  expect(practice).not.toEqual(before);

  const saved = load(toGp(score, settings));
  expect(view(saved)).toEqual(before);
  expect(saved.title).toBe('Uno');
  expect(view(score)).toEqual(practice);
});

test('tells how many curves the format cannot keep', () => {
  expect(countLossyCurves(read('\\title "U"\n.\n5.3{b (0 4)}.4 r r r'))).toBe(0);
  expect(countLossyCurves(read('\\title "U"\n.\n5.3{b (0 4 0 4 0 4)}.4 r r r'))).toBe(1);
});

// Con `node tools/fetch-corpus.mjs` ya hecho.
test.runIf(process.env.CORPUS)(
  'every note, text, lyric, chord and mix of the corpus survives saving',
  () => {
    const summary = (score: model.Score) =>
      score.tracks.map((track) => ({
        name: track.name,
        mix: [track.playbackInfo.volume, track.playbackInfo.balance, track.playbackInfo.program],
        beats: track.staves.map((staff) => ({
          tuning: staff.tuning.join(),
          capo: staff.capo,
          beats: staff.bars.flatMap((bar) =>
            bar.voices.flatMap((voice) =>
              voice.beats
                .filter((beat) => !beat.isEmpty)
                .map((beat) => [
                  [beat.duration, beat.dots, beat.tupletNumerator, beat.graceType, beat.dynamics],
                  [beat.text, beat.lyrics?.join(), beat.chord?.name],
                  beat.notes.map((note) => [
                    [note.string, note.fret, note.realValue, note.isTieDestination, note.isDead],
                    [note.isGhost, note.isPalmMute, note.isLetRing, note.isHammerPullOrigin],
                    [note.slideOutType, note.slideInType, note.vibrato, note.harmonicType],
                  ]),
                ]),
            ),
          ),
        })),
      }));
    const failed = ['3', '4', '5', '6', '7', '8'].flatMap((version) =>
      readdirSync(`test-corpus/guitarpro${version}`).filter((name) => {
        const score = load(new Uint8Array(readFileSync(`test-corpus/guitarpro${version}/${name}`)));
        const saved = load(toGp(score, settings));
        return JSON.stringify(summary(saved)) !== JSON.stringify(summary(score));
      }),
    );
    expect(failed).toEqual([]);
  },
  120_000,
);
