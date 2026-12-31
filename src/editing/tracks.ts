import * as alphaTab from '@coderline/alphatab';
import { type Clef, distinctName, type Part, placeFor } from '../domain/ensembles';
import { ScoreCommand } from './commands';

const { Bar, Beat, Staff, Track, Tuning, Voice } = alphaTab.model;
type Bar = alphaTab.model.Bar;
type Score = alphaTab.model.Score;
type Track = alphaTab.model.Track;

export const CLEFS: Record<Clef, alphaTab.model.Clef> = {
  n: alphaTab.model.Clef.Neutral,
  g2: alphaTab.model.Clef.G2,
  f4: alphaTab.model.Clef.F4,
  c3: alphaTab.model.Clef.C3,
};

/** Las notas de las demás pistas no cambian. */
const NO_NOTES = { staves: [], from: 0, to: -1 };

function reindex(score: Score): void {
  score.tracks.forEach((track, i) => {
    track.index = i;
  });
}

type Channels = [number, number];
/** Todas las baterías se guardan en él. El motor le da a cada una el suyo mientras está abierta. */
const DRUM_CHANNEL = 9;

/** Los dos primeros canales libres. El 9 de cada puerto de 16 es de la batería. */
function freeChannels({ tracks }: Score): Channels {
  const taken = new Set(
    tracks.flatMap(({ playbackInfo }) => [
      playbackInfo.primaryChannel,
      playbackInfo.secondaryChannel,
    ]),
  );
  const free: number[] = [];
  for (let channel = 0; free.length < 2; channel++)
    if (channel % 16 !== DRUM_CHANNEL && !taken.has(channel)) free.push(channel);
  return free as Channels;
}

/** La armadura es de toda la canción: se toma de otra pista que la tenga. */
function emptyBar(like: Bar | undefined, clef: Clef): Bar {
  const bar = new Bar();
  bar.clef = CLEFS[clef];
  if (like && clef !== 'n') {
    bar.keySignature = like.keySignature;
    bar.keySignatureType = like.keySignatureType;
  }
  const voice = new Voice();
  bar.addVoice(voice);
  const beat = new Beat();
  beat.isEmpty = true;
  voice.addBeat(beat);
  return bar;
}

function build(score: Score, part: Part): Track {
  const track = new Track();
  track.name = distinctName(
    part.name,
    score.tracks.map(({ name }) => name),
  );
  track.playbackInfo.program = part.program;
  const channels = part.drums ? [DRUM_CHANNEL, DRUM_CHANNEL] : freeChannels(score);
  [track.playbackInfo.primaryChannel, track.playbackInfo.secondaryChannel] = channels as Channels;
  const like = score.tracks.find((other) => !other.isPercussion)?.staves[0];
  for (const clef of part.clefs) {
    const staff = new Staff();
    staff.isPercussion = part.drums === true;
    staff.displayTranspositionPitch = part.sounding;
    staff.showStandardNotation = true;
    staff.showTablature = part.tuning !== null;
    if (part.tuning) staff.stringTuning = new Tuning('', [...part.tuning], false);
    track.addStaff(staff);
    for (const { index } of score.masterBars) staff.addBar(emptyBar(like?.bars[index], clef));
  }
  return track;
}

/** Vacío, en su lugar de la partitura. `near`: cualquier compás de la canción. */
export function addTrack(near: Bar, part: Part): ScoreCommand {
  const { score } = near.staff.track;
  return new ScoreCommand(
    `Agregar ${part.name}`,
    near,
    () => {
      const track = build(score, part);
      const programs = score.tracks.map((other) =>
        other.isPercussion ? null : other.playbackInfo.program,
      );
      // La batería va al final, como en la partitura de una banda.
      const index = part.drums ? score.tracks.length : placeFor(part.program, programs);
      track.score = score;
      // Arreglo nuevo: el motor compara el de antes con el de después.
      score.tracks = score.tracks.toSpliced(index, 0, track);
      reindex(score);
    },
    NO_NOTES,
  );
}

/** `null` si es la única. */
export function removeTrack(near: Bar): ScoreCommand | null {
  const { track } = near.staff;
  const { score } = track;
  if (score.tracks.length < 2) return null;
  return new ScoreCommand(
    `Quitar ${track.name}`,
    near,
    () => {
      score.tracks = score.tracks.filter((other) => other !== track);
      reindex(score);
    },
    NO_NOTES,
  );
}

/** -1: hacia arriba. `null` si ya está en el borde. */
export function moveTrack(near: Bar, direction: 1 | -1): ScoreCommand | null {
  const { track } = near.staff;
  const { score } = track;
  const target = track.index + direction;
  if (!score.tracks[target]) return null;
  return new ScoreCommand(
    `Mover ${track.name}`,
    near,
    () => {
      score.tracks = score.tracks.toSpliced(track.index, 1).toSpliced(target, 0, track);
      reindex(score);
    },
    NO_NOTES,
  );
}
