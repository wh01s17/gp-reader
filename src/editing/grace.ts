import * as alphaTab from '@coderline/alphatab';

const { Beat, Duration, GraceType, Note } = alphaTab.model;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;
type Voice = alphaTab.model.Voice;

/** Las apoyaturas son tiempos aparte, sin duración propia, delante del suyo. */

export const isGrace = (beat: Beat | undefined): boolean =>
  beat !== undefined && beat.graceType !== GraceType.None;

/** Donde empiezan las de ese tiempo o, si no tiene, el tiempo mismo. */
export function firstOf(voice: Voice, index: number): number {
  let first = index;
  while (isGrace(voice.beats[first - 1])) first--;
  return first;
}

/** Si es una, ella misma; si no, la que tenga justo delante. */
export function graceOf(beat: Beat): Beat | undefined {
  if (isGrace(beat)) return beat;
  const { beats } = beat.voice;
  const before = beats[beats.indexOf(beat) - 1];
  return isGrace(before) ? before : undefined;
}

export function reindex(voice: Voice): void {
  voice.beats.forEach((beat, i) => {
    beat.index = i;
  });
}

const APART = 2;
/** Un tono más abajo en la misma cuerda; en los primeros trastes, más arriba. */
function neighbour(note: Note): Note {
  const near = new Note();
  if (note.isPercussion) {
    near.percussionArticulation = note.percussionArticulation;
    return near;
  }
  if (note.isStringed) {
    near.string = note.string;
    near.fret = note.fret + (note.fret < APART ? APART : -APART);
    return near;
  }
  const pitch = note.octave * 12 + note.tone - APART;
  near.octave = Math.floor(pitch / 12);
  near.tone = pitch % 12;
  return near;
}

function setKind(beat: Beat, type: alphaTab.model.GraceType): void {
  beat.graceType = type;
  // La que va antes del pulso se dibuja tachada.
  beat.graceSlash = type === GraceType.BeforeBeat;
}

/** Pone una delante de esas notas o cambia de clase las que haya. */
export function putGrace(beat: Beat, notes: Note[], type: alphaTab.model.GraceType): void {
  const { voice } = beat;
  if (graceOf(beat)) {
    let last = voice.beats.indexOf(beat);
    if (!isGrace(beat)) last--;
    for (let i = firstOf(voice, last); i <= last; i++) {
      const each = voice.beats[i];
      if (each) setKind(each, type);
    }
    return;
  }
  const grace = new Beat();
  grace.voice = voice;
  grace.duration = Duration.Eighth;
  grace.isEmpty = false;
  grace.dynamics = beat.dynamics;
  setKind(grace, type);
  for (const note of notes) grace.addNote(neighbour(note));
  voice.beats.splice(voice.beats.indexOf(beat), 0, grace);
  reindex(voice);
}

/** Quita todas las del tiempo. */
export function dropGraces(beat: Beat): void {
  const { voice } = beat;
  let end = voice.beats.indexOf(beat);
  while (isGrace(voice.beats[end])) end++;
  const start = firstOf(voice, end);
  voice.beats.splice(start, end - start);
  reindex(voice);
}
