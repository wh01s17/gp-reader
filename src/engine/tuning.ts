import * as alphaTab from '@coderline/alphatab';
import { tuningChange } from '../domain/tunings';

type Staff = alphaTab.model.Staff;

const written = new WeakMap<Staff, alphaTab.model.Tuning>();
/** La que trae el archivo, aunque se haya cambiado. */
export const writtenStringTuning = (staff: Staff) => written.get(staff) ?? staff.stringTuning;
export const writtenTuning = (staff: Staff): number[] => [...writtenStringTuning(staff).tunings];

/** Deja la afinación del archivo, sin recalcular nada: para cambiarla o deshacer un cambio. */
export function dropPracticeTuning(track: alphaTab.model.Track): void {
  for (const staff of track.staves) {
    const original = written.get(staff);
    if (!original) continue;
    const trills = trillsOf(staff);
    staff.stringTuning = original;
    written.delete(staff);
    moveTrills(trills);
  }
}

/** El trino guarda una altura y no un traste: hay que moverla con su cuerda. */
const trillsOf = (staff: Staff) =>
  staff.bars
    .flatMap((bar) => bar.voices.flatMap((voice) => voice.beats.flatMap((beat) => beat.notes)))
    .filter((note) => note.isTrill)
    .map((note) => [note, note.trillFret] as const);

function moveTrills(trills: ReturnType<typeof trillsOf>): void {
  for (const [note, fret] of trills) note.trillValue = fret + note.stringTuning;
}

/** Otras cuerdas u otra cejilla, y los mismos trastes. */
export function restring(staff: Staff, strings: readonly number[], capo = staff.capo): void {
  const trills = trillsOf(staff);
  const { Tuning } = alphaTab.model;
  staff.stringTuning = Tuning.findTuning([...strings]) ?? new Tuning('', [...strings], false);
  staff.capo = capo;
  moveTrills(trills);
}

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
    if (strings === original) dropPracticeTuning(track);
    else {
      if (!written.has(staff)) written.set(staff, staff.stringTuning);
      restring(staff, strings);
    }
    changed = true;
  }
  return changed;
}
