import * as alphaTab from '@coderline/alphatab';
import { tuningChange } from '../domain/tunings';

type Staff = alphaTab.model.Staff;

const written = new WeakMap<Staff, number[]>();
/** La que trae el archivo, aunque se haya cambiado. */
export const writtenTuning = (staff: Staff): number[] => written.get(staff) ?? [...staff.tuning];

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
    written.set(staff, original);
    const { Tuning } = alphaTab.model;
    staff.stringTuning = Tuning.findTuning(strings) ?? new Tuning('', [...strings], false);
    changed = true;
  }
  return changed;
}
