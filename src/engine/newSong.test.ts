import { importer, Settings } from '@coderline/alphatab';
import { expect, test } from 'vitest';
import { ENSEMBLE_IDS, ENSEMBLES, STANDARD_BASS } from '../domain/ensembles';
import {
  fifthsOf,
  type NewSong,
  newSong,
  STYLE_IDS,
  STYLES,
  toAlphaTex,
  withStyle,
} from '../domain/newSong';

const settings = new Settings();
const create = (song: NewSong) =>
  importer.ScoreLoader.loadScoreFromBytes(
    new TextEncoder().encode(toAlphaTex(song, 'prueba')),
    settings,
  );

test('a new song opens empty and with all that was chosen', () => {
  const score = create({
    ...withStyle(newSong(), 'jazz', new Set()),
    title: 'Mi "tema" \\ uno',
    artist: 'Yo',
    key: { root: 7, minor: true },
    bass: STANDARD_BASS,
    piano: true,
  });
  expect([score.title, score.artist, score.tempo]).toEqual(['Mi "tema" \\ uno', 'Yo', 140]);
  expect(score.masterBars).toHaveLength(32);
  expect(score.masterBars.every((bar) => bar.tripletFeel === 2)).toBe(true);
  expect(score.tracks.map((track) => track.name)).toEqual(['Guitarra', 'Bajo', 'Piano']);
  expect(score.tracks.map((track) => track.playbackInfo.program)).toEqual([26, 32, 0]);
  expect(score.tracks[1]?.staves[0]?.tuning).toEqual(STANDARD_BASS);
  for (const staff of score.tracks.flatMap((track) => track.staves)) {
    expect(staff.bars).toHaveLength(32);
    for (const bar of staff.bars) {
      expect(bar.keySignature).toBe(-2);
      expect(bar.voices[0]?.beats.every((beat) => beat.isEmpty)).toBe(true);
    }
  }
  expect(score.tracks[2]?.staves.map((staff) => staff.bars[31]?.clef)).toEqual([4, 3]);
});

test('a band can have drums, or be only drums', () => {
  const band = create({ ...newSong(), key: { root: 2, minor: false }, drums: true });
  expect(band.tracks.map((track) => [track.name, track.isPercussion])).toEqual([
    ['Guitarra', false],
    ['Batería', true],
  ]);
  const bar = band.tracks[1]?.staves[0]?.bars[0];
  // Sin altura no hay clave ni armadura.
  expect([bar?.clef, bar?.keySignature]).toEqual([0, 0]);
  expect(bar?.voices[0]?.beats[0]?.isEmpty).toBe(true);
  const alone = create({ ...newSong(), guitar: null, drums: true });
  expect(alone.tracks).toHaveLength(1);
});

test('every style and key can be created', () => {
  for (const style of STYLE_IDS) {
    const song = withStyle(newSong(), style, new Set());
    const score = create(song);
    const { meter, tempo, bars } = STYLES[style];
    expect(score.masterBars.at(-1)?.timeSignatureNumerator).toBe(meter.numerator);
    expect([score.tempo, score.masterBars.length]).toEqual([tempo, bars]);
  }
  for (let root = 0; root < 12; root++)
    for (const minor of [false, true]) {
      const key = { root, minor };
      const bar = create({ ...newSong(), bars: 1, key }).tracks[0]?.staves[0]?.bars[0];
      expect([bar?.keySignature, bar?.keySignatureType]).toEqual([fifthsOf(key), minor ? 1 : 0]);
    }
});

test('an ensemble starts with its instruments, each written its own way', () => {
  for (const ensemble of ENSEMBLE_IDS) {
    if (ensemble === 'band') continue;
    const { parts } = ENSEMBLES[ensemble];
    const { tracks } = create({ ...newSong(), ensemble, bars: 2, key: { root: 2, minor: false } });
    expect(
      tracks.map(({ name, playbackInfo, staves }) => ({
        name,
        program: playbackInfo.program,
        sounding: staves[0]?.displayTranspositionPitch,
      })),
    ).toEqual(parts.map(({ name, program, sounding }) => ({ name, program, sounding })));
    for (const staff of tracks.flatMap((track) => track.staves)) {
      expect(staff.isStringed).toBe(false);
      expect(staff.bars.map((bar) => bar.keySignature)).toEqual([2, 2]);
    }
  }
});
