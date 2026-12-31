import * as alphaTab from '@coderline/alphatab';
import { tuningChange } from '../domain/tunings';

type Staff = alphaTab.model.Staff;

const written = new WeakMap<Staff, alphaTab.model.Tuning>();
/** La que trae el archivo, aunque se haya cambiado. */
export const writtenStringTuning = (staff: Staff) => written.get(staff) ?? staff.stringTuning;
export const writtenTuning = (staff: Staff): number[] => [...writtenStringTuning(staff).tunings];

/** El trino guarda una altura y no un traste: hay que moverla con su cuerda. */
const trillsOf = (staff: Staff) =>
  staff.bars
    .flatMap((bar) => bar.voices.flatMap((voice) => voice.beats.flatMap((beat) => beat.notes)))
    .filter((note) => note.isTrill)
    .map((note) => [note, note.trillFret] as const);

/**
 * Cambia la altura de las cuerdas y conserva los trastes. `null` repone la del archivo. Devuelve si
 * cambió algo: después hay que llamar a `score.finish`, que guarda alturas ya calculadas.
 */
export function retune(track: alphaTab.model.Track, tuning: number[] | null): boolean {
  let changed = false;
  for (const staff of track.staves) {
    if (!staff.isStringed || track.isPercussion) continue;
    const original = writtenTuning(staff);
    const strings = tuningChange(original, tuning) ?? original;
    if (strings.every((midi, i) => midi === staff.tuning[i])) continue;
    if (!written.has(staff)) written.set(staff, staff.stringTuning);
    const trills = trillsOf(staff);
    const { Tuning } = alphaTab.model;
    staff.stringTuning = Tuning.findTuning(strings) ?? new Tuning('', [...strings], false);
    for (const [note, fret] of trills) note.trillValue = fret + note.stringTuning;
    changed = true;
  }
  return changed;
}
