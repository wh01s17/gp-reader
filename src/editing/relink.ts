import type * as alphaTab from '@coderline/alphatab';

type Staff = alphaTab.model.Staff;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;

/** Lo que `finish` calcula desde cero al abrir un archivo, pero después no limpia. */
function forget(beat: Beat): void {
  beat.isLetRing = false;
  beat.isPalmMute = false;
  beat.isEffectSlurOrigin = false;
  beat.effectSlurOrigin = null;
  beat.effectSlurDestination = null;
  if (!beat.hasTuplet) beat.tupletGroup = null;
  for (const note of beat.notes) {
    note.letRingDestination = null;
    note.palmMuteDestination = null;
    note.hasEffectSlur = false;
    note.isEffectSlurOrigin = false;
    note.effectSlurOrigin = null;
    note.effectSlurDestination = null;
  }
}

/** Un enlace que ya no lleva a la nota siguiente se suelta, y `finish` busca la que corresponda. */
function release(note: Note, next: Beat | undefined, before: Note | undefined): void {
  const { hammerPullDestination: hammered, slideTarget: slid, tieOrigin } = note;
  if (hammered && hammered.beat !== next) {
    hammered.hammerPullOrigin = null;
    note.hammerPullDestination = null;
  }
  if (slid && slid.beat !== next) {
    slid.slideOrigin = null;
    note.slideTarget = null;
  }
  // Las ligaduras entre voces distintas vienen escritas en el archivo: no se adivinan.
  if (tieOrigin && note.isStringed && tieOrigin !== before)
    if (tieOrigin.beat.voice.index === note.beat.voice.index) {
      if (tieOrigin.tieDestination === note) tieOrigin.tieDestination = null;
      note.tieOrigin = null;
    }
}

/** Prepara el pentagrama para `finish` después de agregar, quitar o mover tiempos y notas. */
export function relink(staff: Staff): void {
  const voices = Math.max(0, ...staff.bars.map((bar) => bar.voices.length));
  for (let index = 0; index < voices; index++) {
    const beats = staff.bars.flatMap((bar) => bar.voices[index]?.beats ?? []);
    /** Última nota de cada cuerda. */
    const last = new Map<number, Note>();
    beats.forEach((beat, i) => {
      forget(beat);
      for (const note of beat.notes) release(note, beats[i + 1], last.get(note.string));
      for (const note of beat.notes) if (note.isStringed) last.set(note.string, note);
    });
  }
}
