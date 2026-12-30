import { describe, expect, it } from 'vitest';
import { MIN_FRETS } from '../../domain/fretboard';
import { notesBetween, RIFF_BEATS, riff } from './riff';

describe('riff', () => {
  it('stays on the frets each neck shows', () => {
    for (const note of riff(false)) expect(note.fret).toBeLessThanOrEqual(MIN_FRETS);
    for (const note of riff(true)) {
      expect(note.fret).toBeGreaterThanOrEqual(0);
      expect(note.fret).toBeLessThanOrEqual(12);
    }
  });

  it('gives every string a fair share of the notes', () => {
    for (const string of [1, 2, 3, 4, 5, 6])
      expect(riff(false).filter((note) => note.string === string).length).toBeGreaterThan(3);
  });

  it('finds every note exactly once across loops', () => {
    const notes = riff(false);
    let count = 0;
    for (let beat = -0.01; beat < RIFF_BEATS * 3 - 0.02; beat += 0.07)
      count += notesBetween(notes, beat, Math.min(beat + 0.07, RIFF_BEATS * 3 - 0.02)).length;
    expect(count).toBe(notes.length * 3);
  });

  it('places the notes of the next loop after the current one', () => {
    expect(notesBetween(riff(false), RIFF_BEATS - 0.1, RIFF_BEATS)[0]?.at).toBe(RIFF_BEATS);
  });
});
