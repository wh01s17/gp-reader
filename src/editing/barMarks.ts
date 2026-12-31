import * as alphaTab from '@coderline/alphatab';
import { type BarMarks, type Feel, type Key, MAX_ENDINGS, writtenFifths } from '../domain/barMarks';
import type { Meter } from '../domain/metronome';
import type { Scope } from './change';
import { ScoreCommand } from './commands';

const { Automation, AutomationType, BeamingRules, Section } = alphaTab.model;
type Bar = alphaTab.model.Bar;
type MasterBar = alphaTab.model.MasterBar;
type Score = alphaTab.model.Score;

const USUAL_TEMPO = 120;

/** Los compases de todas las pistas, sin sus notas: ninguna cambia. */
const barsOnly = (score: Score): Scope => ({
  staves: score.tracks.flatMap((track) => track.staves),
  from: 0,
  to: -1,
});

const masterOf = (bar: Bar): MasterBar => bar.masterBar;

/** Desde ese compás hasta el próximo que ya era distinto. */
function stretch(score: Score, index: number, same: (a: number, b: number) => boolean): number[] {
  const bars = [index];
  for (let next = index + 1; next < score.masterBars.length && same(next - 1, next); next++)
    bars.push(next);
  return bars;
}

const command = (bar: Bar, label: string, mutate: (score: Score, master: MasterBar) => void) => {
  const { score } = bar.staff.track;
  return new ScoreCommand(label, bar, () => mutate(score, masterOf(bar)), barsOnly(score));
};

/** Las que no se parten en grupos iguales, como las agrupa alphaTab. */
const UNEVEN: Record<number, number[]> = { 1: [1], 5: [3, 2], 7: [4, 3], 8: [3, 3, 2] };

/** Cómo se agrupan las corcheas. De a tres en los compases compuestos; si no, por pulso. */
function beaming({ numerator, denominator }: Meter): alphaTab.model.BeamingRules {
  const rules = new BeamingRules();
  const equal = (size: number) => Array<number>(numerator / size).fill(size);
  const figure = Math.max(4, denominator) as unknown as alphaTab.model.Duration;
  if (denominator < 8) rules.groups.set(figure, Array<number>(numerator).fill(4 / denominator));
  else if (numerator % 3 === 0) rules.groups.set(figure, equal(3));
  else rules.groups.set(figure, UNEVEN[numerator] ?? equal(numerator % 2 ? 1 : 2));
  return rules;
}

/** La que vale en un compás: la suya o la última de antes. */
function beamingAt({ masterBars }: Score, index: number): alphaTab.model.BeamingRules | undefined {
  return masterBars.slice(0, index + 1).findLast((master) => master.beamingRules)?.beamingRules;
}

function copyOf(rules: alphaTab.model.BeamingRules): alphaTab.model.BeamingRules {
  const copy = new BeamingRules();
  for (const [figure, groups] of rules.groups) copy.groups.set(figure, [...groups]);
  return copy;
}

/** Pone esa cifra en compases seguidos. Parte de un comando. */
export function writeMeter(score: Score, bars: readonly number[], meter: Meter): void {
  const { masterBars } = score;
  const first = bars[0] ?? 0;
  const next = masterBars[first + bars.length];
  // Un archivo puede traer su agrupación de corcheas, y cada compás hereda la del anterior.
  const inherited = beamingAt(score, first + bars.length - 1);
  if (inherited && next && !next.beamingRules) next.beamingRules = copyOf(inherited);
  for (const i of bars) {
    const master = masterBars[i];
    if (!master) continue;
    master.timeSignatureNumerator = meter.numerator;
    master.timeSignatureDenominator = meter.denominator;
    master.timeSignatureCommon = false;
    master.beamingRules = inherited && i === first ? beaming(meter) : undefined;
  }
}

export function setMeter(bar: Bar, meter: Meter): ScoreCommand {
  return command(bar, `Compás de ${meter.numerator}/${meter.denominator}`, (score, { index }) => {
    const meterAt = (i: number) => {
      const master = score.masterBars[i];
      return `${master?.timeSignatureNumerator}/${master?.timeSignatureDenominator}`;
    };
    const changed = stretch(score, index, (a, b) => meterAt(a) === meterAt(b));
    writeMeter(score, changed, meter);
  });
}

export function setFeel(bar: Bar, feel: Feel): ScoreCommand {
  return command(bar, 'Cambiar swing', (score, { index }) => {
    const { masterBars } = score;
    const feelAt = (i: number) => masterBars[i]?.tripletFeel;
    for (const i of stretch(score, index, (a, b) => feelAt(a) === feelAt(b))) {
      const master = masterBars[i];
      if (master) master.tripletFeel = feel as unknown as alphaTab.model.TripletFeel;
    }
  });
}

/** La tonalidad como suena. Un `.gp` guarda la del primer pentagrama y deduce las demás. */
function keyAt(score: Score, index: number): Key {
  const staff = score.tracks[0]?.staves[0];
  const bar = staff?.bars[index];
  if (!staff || !bar) return { fifths: 0, minor: false };
  return {
    fifths: writtenFifths(bar.keySignature, -staff.displayTranspositionPitch),
    minor: bar.keySignatureType === alphaTab.model.KeySignatureType.Minor,
  };
}

export function setKey(bar: Bar, key: Key): ScoreCommand {
  return command(bar, 'Cambiar tonalidad', (score, { index }) => {
    const nameAt = (i: number) => Object.values(keyAt(score, i)).join();
    const changed = stretch(score, index, (a, b) => nameAt(a) === nameAt(b));
    const { Major, Minor } = alphaTab.model.KeySignatureType;
    for (const staff of score.tracks.flatMap((track) => track.staves))
      for (const i of changed) {
        const each = staff.bars[i];
        if (!each) continue;
        each.keySignature = writtenFifths(key.fifths, staff.displayTranspositionPitch);
        each.keySignatureType = key.minor ? Minor : Major;
      }
  });
}

const atStart = (master: MasterBar) => master.tempoAutomations.find((each) => !each.ratioPosition);

function tempoBefore({ previousMasterBar }: MasterBar): number {
  for (let master = previousMasterBar; master; master = master.previousMasterBar) {
    const last = master.tempoAutomations.at(-1);
    if (last) return last.value;
  }
  return USUAL_TEMPO;
}

/** El mismo tempo que ya venía quita el cambio. */
export function setTempo(bar: Bar, tempo: number): ScoreCommand {
  return command(bar, 'Cambiar tempo', (_, master) => {
    const own = atStart(master);
    if (own?.value === tempo) return;
    const others = master.tempoAutomations.filter((each) => each !== own);
    const needed = !master.index || tempo !== tempoBefore(master);
    const now = Object.assign(new Automation(), own, {
      type: AutomationType.Tempo,
      value: tempo,
      isVisible: true,
    });
    master.tempoAutomations = needed ? [now, ...others] : others;
  });
}

export function dropTempo(bar: Bar): ScoreCommand | null {
  const master = masterOf(bar);
  return master.index && atStart(master) ? setTempo(bar, tempoBefore(master)) : null;
}

export function toggleRepeatStart(bar: Bar): ScoreCommand {
  const label = masterOf(bar).isRepeatStart ? 'Quitar repetición' : 'Repetir desde aquí';
  return command(bar, label, (score, master) => {
    master.isRepeatStart = !master.isRepeatStart;
    score.rebuildRepeatGroups();
  });
}

/** Cuántas veces suena en total. 0 quita la barra. */
export function setRepeats(bar: Bar, times: number): ScoreCommand {
  return command(bar, times ? 'Repetir hasta aquí' : 'Quitar repetición', (score, master) => {
    master.repeatCount = times;
    score.rebuildRepeatGroups();
  });
}

/** Los compases que cubre el corchete de un final: los que ya lo tienen, o desde este hasta donde se repite. */
function endingBars(score: Score, from: MasterBar): MasterBar[] {
  const { masterBars } = score;
  const { alternateEndings: endings, index } = from;
  let first = index;
  let last = index;
  if (endings) {
    while (first && masterBars[first - 1]?.alternateEndings === endings) first--;
    while (masterBars[last + 1]?.alternateEndings === endings) last++;
    return masterBars.slice(first, last + 1);
  }
  for (const master of masterBars.slice(index)) {
    const beyond = master !== from && master.isRepeatStart;
    if (beyond || master.alternateEndings) break;
    if (master.isRepeatEnd) return masterBars.slice(index, master.index + 1);
  }
  return [from];
}

/** Pone o quita una vuelta, contada desde 1, de aquellas en que se toca el compás. */
export function toggleEnding(bar: Bar, pass: number): ScoreCommand {
  return command(bar, `Final ${pass}`, (score, master) => {
    const endings = master.alternateEndings ^ (1 << (pass - 1));
    for (const each of endingBars(score, master)) each.alternateEndings = endings;
  });
}

const sectionText = ({ section }: MasterBar): string =>
  section ? section.text.trim() || section.marker.trim() : '';

/** Desde ese compás hasta la próxima. Sin nombre, la quita. */
export function setSection(bar: Bar, name: string): ScoreCommand | null {
  const wanted = name.trim();
  if (wanted === sectionText(masterOf(bar))) return null;
  return command(bar, wanted ? `Sección ${wanted}` : 'Quitar sección', (_, master) => {
    master.section = wanted ? Object.assign(new Section(), master.section, { text: wanted }) : null;
  });
}

export function marksOf(bar: Bar): BarMarks {
  const { score } = bar.staff.track;
  const master = masterOf(bar);
  const { repeatGroup } = master;
  const own = atStart(master);
  return {
    meter: {
      numerator: master.timeSignatureNumerator,
      denominator: master.timeSignatureDenominator,
    },
    key: keyAt(score, master.index),
    feel: master.tripletFeel as unknown as Feel,
    tempo: Math.round(own?.value ?? tempoBefore(master)),
    tempoHere: Boolean(own),
    repeatStart: master.isRepeatStart,
    repeats: master.repeatCount,
    repeatFrom: repeatGroup?.opening?.index ?? 0,
    unclosed: !repeatGroup?.isClosed && (master.isRepeatStart || master.alternateEndings > 0),
    section: sectionText(master),
    endings: Array.from({ length: MAX_ENDINGS }, (_, i) => i + 1).filter(
      (pass) => master.alternateEndings & (1 << (pass - 1)),
    ),
  };
}
