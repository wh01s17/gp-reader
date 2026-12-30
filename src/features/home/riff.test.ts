import { describe, expect, it } from 'vitest';
import { fretCenter, MIN_FRETS } from '../../domain/fretboard';
import { notesBetween, RIFF_BEATS, riff, SHORT_NECK } from './riff';

describe('riff', () => {
  it('stays on the frets each neck shows', () => {
    for (const note of riff('high')) expect(note.fret).toBeLessThanOrEqual(MIN_FRETS);
    for (const note of riff('low')) expect(note.fret).toBeGreaterThanOrEqual(0);
    for (const note of riff('spread')) expect(note.fret).toBeLessThanOrEqual(SHORT_NECK);
  });

  it('uses the whole width of a short neck, evenly', () => {
    const at = riff('spread').map((note) => fretCenter(note.fret, SHORT_NECK));
    expect(Math.min(...at)).toBeLessThan(0.25);
    expect(Math.max(...at)).toBeGreaterThan(0.9);
    const middle = at.reduce((sum, x) => sum + x) / at.length;
    expect(Math.abs(middle - 0.5)).toBeLessThan(0.12);
  });

  it('gives every string a fair share of the notes', () => {
    for (const place of ['high', 'spread'] as const)
      for (const string of [1, 2, 3, 4, 5, 6])
        expect(riff(place).filter((note) => note.string === string).length).toBeGreaterThan(3);
  });

  it('finds every note exactly once across loops', () => {
    const notes = riff('high');
    let count = 0;
    for (let beat = -0.01; beat < RIFF_BEATS * 3 - 0.02; beat += 0.07)
      count += notesBetween(notes, beat, Math.min(beat + 0.07, RIFF_BEATS * 3 - 0.02)).length;
    expect(count).toBe(notes.length * 3);
  });

  it('places the notes of the next loop after the current one', () => {
    expect(notesBetween(riff('high'), RIFF_BEATS - 0.1, RIFF_BEATS)[0]?.at).toBe(RIFF_BEATS);
  });
});
