import * as alphaTab from '@coderline/alphatab';
import type { WrittenChord } from '../domain/chords';
import { chordShape } from '../domain/chords';
import type { NoteValue } from '../domain/editing';
import { ensureBeat, modelString, ScoreCommand, staffOf } from './commands';
import { beatsOf } from './reading';

const { Chord, Note } = alphaTab.model;
type Beat = alphaTab.model.Beat;
type Staff = alphaTab.model.Staff;
type Voice = alphaTab.model.Voice;

/** Los que ya nadie usa seguirían en la lista de diagramas. */
export function dropUnused(staff: Staff, ids: ReadonlySet<string>): void {
  const used = new Set(beatsOf(staff.bars).map((beat) => beat.chordId));
  staff.chords = new Map([...(staff.chords ?? [])].filter(([id]) => used.has(id) || !ids.has(id)));
}

/** Los archivos no llevan ♭ ni ♯ en el nombre de un acorde. */
const plain = (name: string) => name.replaceAll('♭', 'b').replaceAll('♯', '#');

function nameBeat(beat: Beat, chord: WrittenChord | null): void {
  const { staff } = beat.voice.bar;
  const old = beat.chordId;
  beat.chordId = null;
  if (chord) {
    const made = new Chord();
    made.name = plain(chord.name);
    const { frets } = chord;
    made.showDiagram = Boolean(frets && chord.diagram);
    made.showFingering = made.showDiagram;
    if (frets && chord.diagram) {
      const { first, barre } = chordShape(
        frets.map((fret, i) => ({ string: i + 1, fret, isDead: false })),
        frets.length,
        0,
      );
      made.firstFret = first;
      made.strings = frets.map((fret) => fret ?? -1);
      made.barreFrets = barre ? [barre.fret] : [];
    }
    const id = [made.name, ...(made.showDiagram ? [made.strings.join('.')] : [])].join(' ');
    if (!staff.hasChord(id)) {
      // Una tabla nueva: la de antes queda anotada para deshacer.
      staff.chords = new Map(staff.chords);
      staff.addChord(id, made);
    }
    beat.chordId = id;
  }
  if (old && old !== beat.chordId) dropUnused(staff, new Set([old]));
}

/** Los que se dibujan al inicio de la hoja: si son otros, hay que dibujarla entera. */
export const drawnChords = ({ tracks }: alphaTab.model.Score): string =>
  tracks
    .flatMap(({ staves }) => staves.flatMap(({ chords }) => [...(chords?.values() ?? [])]))
    .filter((chord) => chord.showDiagram)
    .map((chord) => chord.uniqueId)
    .join();

export const chordNameOf = (beat: Beat | undefined): string => beat?.chord?.name ?? '';

/** El nombre sobre el tiempo, sin tocar sus notas. `null` lo quita. */
export function nameChord(beat: Beat | undefined, name: string | null): ScoreCommand | null {
  if (!beat || chordNameOf(beat) === plain(name ?? '')) return null;
  const label = name ? 'Nombrar acorde' : 'Quitar nombre del acorde';
  return new ScoreCommand(label, beat.voice.bar, () =>
    nameBeat(beat, name ? { name, diagram: false } : null),
  );
}

/** El acorde entero en ese tiempo, en lugar de las notas que haya. */
export function writeChord(
  voice: Voice,
  index: number,
  value: NoteValue,
  chord: WrittenChord,
): ScoreCommand | null {
  const staff = staffOf(voice);
  if (staff.isPercussion || (staff.isStringed ? !chord.frets : !chord.midis)) return null;
  return new ScoreCommand(`Escribir ${chord.name}`, voice.bar, () => {
    const beat = ensureBeat(voice, index, value);
    for (const note of [...beat.notes]) beat.removeNote(note);
    if (staff.isStringed)
      chord.frets?.forEach((fret, i) => {
        if (fret === null) return;
        const note = new Note();
        note.string = modelString(staff, i + 1);
        note.fret = fret;
        beat.addNote(note);
      });
    else
      for (const midi of chord.midis ?? []) {
        const written = midi + staff.transpositionPitch;
        const note = new Note();
        note.octave = Math.floor(written / 12);
        note.tone = written % 12;
        beat.addNote(note);
      }
    nameBeat(beat, chord);
  });
}
