import * as alphaTab from '@coderline/alphatab';
import type { BarRange } from '../domain/types';

const { Automation, AutomationType, JsonConverter, SimileMark } = alphaTab.model;
type Score = alphaTab.model.Score;
type Bar = alphaTab.model.Bar;
type Beat = alphaTab.model.Beat;

const beatsOf = (bars: Bar[]): Beat[] =>
  bars.flatMap((bar) => bar.voices.flatMap((voice) => voice.beats));

/** El compás se imprime como «igual que antes»: de dónde salen en realidad sus notas. */
function sourceOf(bar: Bar): Bar {
  if (bar.simileMark === SimileMark.None) return bar;
  const back = bar.simileMark === SimileMark.Simple ? 1 : 2;
  const source = bar.staff.bars[bar.index - back];
  return source ? sourceOf(source) : bar;
}

/** Una repetición o un salto con un extremo fuera del tramo ya no se puede tocar como estaba. */
function cutJumps(score: Score, { start, end }: BarRange): void {
  const whole = start === 0 && end === score.masterBars.length - 1;
  if (whole) return;
  const broken = score.masterBars.slice(start, end + 1).filter(({ repeatGroup }) => {
    const { opening, closings } = repeatGroup;
    const last = closings.at(-1);
    return !opening || !last || opening.index < start || last.index > end;
  });
  for (const bar of broken) {
    bar.isRepeatStart = false;
    bar.repeatCount = 0;
    bar.alternateEndings = 0;
  }
  for (const bar of score.masterBars) bar.directions = null;
}

/** El tempo y las reglas de barrado se anotan solo donde cambian: el primer compás los hereda. */
function carryMasterBar(score: Score, start: number): void {
  const first = score.masterBars[start];
  if (!first) return;
  const before = score.masterBars.slice(0, start);
  if (!first.tempoAutomations.some((tempo) => tempo.ratioPosition === 0)) {
    const last = before.flatMap((bar) => bar.tempoAutomations).at(-1);
    const tempo = Automation.buildTempoAutomation(false, 0, last?.value ?? score.tempo, 2);
    first.tempoAutomations = [tempo, ...first.tempoAutomations];
  }
  first.beamingRules ??= before.findLast((bar) => bar.beamingRules)?.beamingRules;
}

/** Instrumento, volumen y paneo que la pista ya había cambiado antes del tramo. */
function carrySound(track: alphaTab.model.Track, start: number): void {
  const info = track.playbackInfo;
  for (const staff of track.staves)
    for (const beat of beatsOf(staff.bars.slice(0, start)))
      for (const { type, value } of beat.automations) {
        if (type === AutomationType.Volume) info.volume = value;
        else if (type === AutomationType.Balance) info.balance = value;
        else if (track.isPercussion) continue;
        else if (type === AutomationType.Instrument) info.program = value;
        else if (type === AutomationType.Bank) info.bank = value;
      }
}

/**
 * Una canción nueva con solo esos compases, así la hoja, el mapa, la navegación y el audio no pueden
 * salirse. `score` queda inservible. El paso por JSON rehace los enlaces entre notas: los que apuntaban
 * fuera desaparecen, y una nota ligada a otra anterior al tramo pasa a tocarse.
 */
export function excerpt(score: Score, range: BarRange, settings: alphaTab.Settings): Score {
  const { start, end } = range;
  cutJumps(score, range);
  carryMasterBar(score, start);
  score.masterBars = score.masterBars.slice(start, end + 1);

  // Cada verso se cuenta desde su primera sílaba: se reescriben sobre los tiempos que quedan.
  const lyrics: (string[] | null)[] = [];
  for (const track of score.tracks) {
    carrySound(track, start);
    for (const staff of track.staves) {
      const bars = staff.bars.slice(start, end + 1);
      const inherited = bars.slice(0, 2).map((bar) => sourceOf(bar));
      inherited.forEach((source, i) => {
        const bar = bars[i];
        if (!bar || source.index >= start) return;
        bar.voices = source.voices;
        bar.simileMark = SimileMark.None;
      });
      lyrics.push(...beatsOf(bars).map((beat) => beat.lyrics));
      staff.bars = bars;
      staff.lyrics = null;
    }
  }

  const cut = JsonConverter.jsObjectToScore(JsonConverter.scoreToJsObject(score), settings);
  const beats = cut.tracks.flatMap((track) => track.staves.flatMap((staff) => beatsOf(staff.bars)));
  beats.forEach((beat, i) => {
    const words = lyrics[i];
    if (words) beat.lyrics = words;
  });
  return cut;
}
