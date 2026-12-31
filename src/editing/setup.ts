import * as alphaTab from '@coderline/alphatab';
import { type Part, partOf } from '../domain/ensembles';
import { dropPracticeTuning, restring, writtenTuning } from '../engine/tuning';
import { ScoreCommand } from './commands';
import { adapt, beatsOf, type Reading, readingOf } from './reading';
import { CLEFS } from './tracks';

const { Chord } = alphaTab.model;
type Bar = alphaTab.model.Bar;
type Staff = alphaTab.model.Staff;
type Track = alphaTab.model.Track;

/** Con otras cuerdas o cejilla: los mismos trastes, que suenan distinto, o el mismo sonido en otros trastes. */
export type Keep = 'frets' | 'sound';

/** Un cambio al instrumento mismo. La afinación de práctica se deja de lado: no es parte del archivo. */
class SetupCommand extends ScoreCommand {
  readonly #track: Track;

  constructor(label: string, near: Bar, mutate: () => void) {
    const { track } = near.staff;
    super(label, near, mutate, { staves: track.staves });
    this.#track = track;
  }

  override get changesTracks(): boolean {
    return true;
  }

  override execute(context: Parameters<ScoreCommand['execute']>[0]): boolean {
    dropPracticeTuning(this.#track);
    return super.execute(context);
  }

  override undo(context: Parameters<ScoreCommand['undo']>[0]): void {
    dropPracticeTuning(this.#track);
    super.undo(context);
  }
}

export function setName(near: Bar, name: string): ScoreCommand | null {
  const { track } = near.staff;
  const wanted = name.trim();
  if (!wanted || wanted === track.name) return null;
  return new SetupCommand('Cambiar nombre', near, () => {
    track.name = wanted;
    // Vacío, alphaTab lo saca del nombre.
    track.shortName = '';
  });
}

const stringedStaves = (track: Track): Staff[] =>
  track.isPercussion ? [] : track.staves.filter((staff) => staff.isStringed);

/** Los diagramas dicen dónde poner los dedos: con otros trastes serían falsos. Queda el nombre. */
function hideDiagrams(staff: Staff): void {
  if (!staff.chords) return;
  staff.chords = new Map(
    [...staff.chords].map(([id, chord]) => [
      id,
      Object.assign(new Chord(), chord, { showDiagram: false }),
    ]),
  );
}

function reread(staff: Staff, change: () => void): void {
  const from: Reading = readingOf(staff);
  change();
  adapt(beatsOf(staff.bars), from, readingOf(staff), staff, false);
  hideDiagrams(staff);
}

/** Con otra cantidad de cuerdas no hay trastes que mantener: se mantiene el sonido. */
export function setTuning(near: Bar, strings: readonly number[], keep: Keep): ScoreCommand | null {
  const { track } = near.staff;
  const staves = stringedStaves(track);
  const same = staves.every((staff) => writtenTuning(staff).join() === strings.join());
  if (same || !strings.length) return null;
  return new SetupCommand('Cambiar afinación', near, () => {
    for (const staff of staves) {
      if (keep === 'frets' && staff.tuning.length === strings.length) restring(staff, strings);
      else reread(staff, () => restring(staff, strings));
    }
  });
}

export function setCapo(near: Bar, fret: number, keep: Keep): ScoreCommand | null {
  const staves = stringedStaves(near.staff.track);
  if (staves.every((staff) => staff.capo === fret)) return null;
  return new SetupCommand(fret ? `Cejilla en ${fret}` : 'Quitar cejilla', near, () => {
    for (const staff of staves) {
      const move = () => restring(staff, [...staff.tuning], fret);
      if (keep === 'sound') reread(staff, move);
      else move();
    }
  });
}

/** El instrumento del archivo, con la clave y la octava en que se escribe. A una guitarra le pone cuerdas. */
export function setProgram(near: Bar, program: number): ScoreCommand | null {
  const { track } = near.staff;
  if (track.isPercussion || track.playbackInfo.program === program) return null;
  const now = partOf(program);
  const before = partOf(track.playbackInfo.program);
  return new SetupCommand(`Cambiar a ${now.name.toLowerCase()}`, near, () => {
    track.playbackInfo.program = program;
    for (const staff of track.staves) rewrite(staff, staff.index, before, now);
  });
}

function rewrite(staff: Staff, index: number, before: Part, now: Part): void {
  staff.displayTranspositionPitch += now.sounding - before.sounding;
  const from = before.clefs[index];
  const to = now.clefs[index];
  if (from && to && from !== to)
    for (const bar of staff.bars) if (bar.clef === CLEFS[from]) bar.clef = CLEFS[to];
  const { tuning } = now;
  if (tuning && !staff.isStringed) reread(staff, () => restring(staff, tuning));
}
