import { expect, test } from 'vitest';
import { readMidi } from './midiFile';

const text = (value: string) => [...value].map((char) => char.charCodeAt(0));
const size = (value: number) => [0, 0, value >> 8, value & 255];
const chunk = (id: string, body: number[]) => [...text(id), ...size(body.length), ...body];
const midi = (tracks: number[][], division = [0, 96]) =>
  new Uint8Array([
    ...chunk('MThd', [0, 1, 0, tracks.length, ...division]),
    ...tracks.flatMap((track) => chunk('MTrk', track)),
  ]);

test('reads names, tempo, meter, key and notes, also when the status is not repeated', () => {
  const song = readMidi(
    midi([
      // «Canción» en la codificación antigua de Windows, 3/4, La menor y 100 bpm.
      [
        ...[0, 0xff, 3, 7, ...text('Canci\xf3n'), 0, 0xff, 0x58, 4, 3, 2, 24, 8],
        ...[0, 0xff, 0x59, 2, 0xfd, 1, 0, 0xff, 0x51, 3, 0x09, 0x27, 0xc0, 0, 0xff, 0x2f, 0],
      ],
      [
        ...[0, 0xff, 3, 4, ...text('Bajo'), 0, 0xc2, 33, 0, 0x92, 40, 90],
        // 192 tics son dos negras. Fuerza cero suelta la tecla.
        ...[0x81, 0x40, 40, 0, 0, 43, 70, 96, 43, 0, 0, 0xff, 0x2f, 0],
      ],
    ]),
  );
  expect(song.title).toBe('Canción');
  expect(song.meters).toEqual([{ at: 0, numerator: 3, denominator: 4 }]);
  expect(song.keys).toEqual([{ at: 0, fifths: -3, minor: true }]);
  expect(song.tempos).toEqual([{ at: 0, bpm: 100 }]);
  expect(song.parts).toEqual([
    {
      name: 'Bajo',
      program: 33,
      drums: false,
      notes: [
        { midi: 40, start: 0, end: 2, force: 90 },
        { midi: 43, start: 2, end: 3, force: 70 },
      ],
    },
  ]);
});

test('one track with several channels is split, and a cut file gives what it has', () => {
  const played = [0, 0x90, 60, 90, 0, 0x99, 36, 90, 96, 0x80, 60, 0, 0, 0x89, 36, 0];
  const song = readMidi(midi([played]));
  expect(song.parts.map(({ drums, notes }) => [drums, notes.length])).toEqual([
    [false, 1],
    [true, 1],
  ]);
  expect(readMidi(midi([played]).subarray(0, -6)).parts[0]?.notes).toHaveLength(1);
  expect(() => readMidi(midi([[0, 0xff, 0x2f, 0]]))).toThrow('without notes');
  expect(() => readMidi(midi([played], [0xe7, 40]))).toThrow('time division');
  expect(() => readMidi(new Uint8Array(text('RIFF')))).toThrow('Not a MIDI');
});
