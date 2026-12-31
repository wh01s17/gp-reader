import * as alphaTab from '@coderline/alphatab';
import type { Scope } from './change';
import { ScoreCommand } from './commands';
import { keepLyrics } from './words';

const { Bar, Beat, MasterBar, Voice } = alphaTab.model;
type Bar = alphaTab.model.Bar;
type MasterBar = alphaTab.model.MasterBar;
type Score = alphaTab.model.Score;

const stavesOf = (score: Score) => score.tracks.flatMap((track) => track.staves);

/** Un compás vale para todas las pistas. Sus notas solo cambian cerca: hasta donde llega una ligadura. */
const around = (score: Score, index: number): Scope => ({
  staves: stavesOf(score),
  from: index - 4,
  to: index + 8,
});

/** Rehace índices, vecinos e inicios después de agregar o quitar. */
function link(score: Score): void {
  score.masterBars.forEach((bar, i) => {
    const before = score.masterBars[i - 1] ?? null;
    bar.index = i;
    bar.previousMasterBar = before;
    bar.nextMasterBar = score.masterBars[i + 1] ?? null;
    bar.start = before ? before.start + (before.isAnacrusis ? 0 : before.calculateDuration()) : 0;
  });
  for (const { bars } of stavesOf(score))
    bars.forEach((bar, i) => {
      bar.index = i;
      bar.previousBar = bars[i - 1] ?? null;
      bar.nextBar = bars[i + 1] ?? null;
    });
  score.rebuildRepeatGroups();
}

/** Con la misma clave y armadura. */
export function blankBar(like: Bar): Bar {
  const bar = new Bar();
  bar.staff = like.staff;
  bar.clef = like.clef;
  bar.clefOttava = like.clefOttava;
  bar.keySignature = like.keySignature;
  bar.keySignatureType = like.keySignatureType;
  const voice = new Voice();
  bar.addVoice(voice);
  const beat = new Beat();
  beat.isEmpty = true;
  voice.addBeat(beat);
  return bar;
}

/** La voz con esa posición en cada compás del pentagrama: las que falten, vacías. Devuelve si agregó alguna. */
export function ensureVoice(staff: alphaTab.model.Staff, index: number): boolean {
  let added = false;
  for (const bar of staff.bars)
    while (bar.voices.length <= index) {
      const voice = new Voice();
      bar.addVoice(voice);
      const beat = new Beat();
      beat.isEmpty = true;
      voice.addBeat(beat);
      added = true;
    }
  return added;
}

/** Abre un lugar en todas las pistas, con el compás, la armadura y el swing del anterior. */
function openBar(score: Score, index: number): void {
  const like = score.masterBars[index - 1] ?? score.masterBars[index];
  if (!like) return;
  const master = new MasterBar();
  master.score = score;
  master.timeSignatureNumerator = like.timeSignatureNumerator;
  master.timeSignatureDenominator = like.timeSignatureDenominator;
  master.timeSignatureCommon = like.timeSignatureCommon;
  master.tripletFeel = like.tripletFeel;
  if (index === 0) {
    // El tempo inicial es del primer compás, sea cual sea.
    master.tempoAutomations = like.tempoAutomations.filter((tempo) => !tempo.ratioPosition);
    like.tempoAutomations = like.tempoAutomations.filter((tempo) => tempo.ratioPosition);
  }
  score.masterBars.splice(index, 0, master);
  for (const { bars } of stavesOf(score)) {
    const source = bars[index - 1] ?? bars[index];
    if (source) bars.splice(index, 0, blankBar(source));
  }
}

/** Varios compases vacíos en ese lugar. Parte de un comando. */
export function openBars(score: Score, index: number, count: number): void {
  if (count <= 0) return;
  for (let i = 0; i < count; i++) openBar(score, index);
  link(score);
}

/** Un compás vacío en ese lugar. */
export function insertBar(near: Bar, index: number): ScoreCommand {
  const { score } = near.staff.track;
  const label = index < score.masterBars.length ? 'Insertar compás' : 'Agregar compás';
  const open = () => keepLyrics(stavesOf(score), () => openBars(score, index, 1));
  return new ScoreCommand(label, near, open, around(score, index));
}

/** Sin el primero o el último, lo que se repetía se sigue repitiendo. */
function keepRepeat({ masterBars }: Score, gone: MasterBar): void {
  const { index, isRepeatStart, isRepeatEnd, repeatCount } = gone;
  const next = masterBars[index];
  const before = masterBars[index - 1];
  // Uno solo que se repetía se va con su repetición.
  if (isRepeatStart && !isRepeatEnd && next) next.isRepeatStart = true;
  if (isRepeatEnd && !isRepeatStart && before && !before.isRepeatEnd)
    before.repeatCount = repeatCount;
}

/** Quita el compás en todas las pistas. `null` si es el único. */
export function removeBar(bar: Bar): ScoreCommand | null {
  const { score } = bar.staff.track;
  const { index } = bar;
  if (score.masterBars.length < 2) return null;
  return new ScoreCommand(
    'Borrar compás',
    bar,
    () => {
      const [gone] = score.masterBars.splice(index, 1);
      if (gone) keepRepeat(score, gone);
      keepLyrics(stavesOf(score), () => {
        for (const { bars } of stavesOf(score)) bars.splice(index, 1);
      });
      const next = score.masterBars[index];
      if (gone && next) {
        // Lo que empezaba aquí sigue valiendo para lo que viene.
        next.section ??= gone.section;
        next.beamingRules ??= gone.beamingRules;
        if (!next.tempoAutomations.some((tempo) => !tempo.ratioPosition)) {
          const last = gone.tempoAutomations.at(-1);
          const { Automation } = alphaTab.model;
          if (last)
            next.tempoAutomations = [
              Object.assign(new Automation(), last, { ratioPosition: 0 }),
              ...next.tempoAutomations,
            ];
        }
      }
      link(score);
    },
    around(score, index),
  );
}
