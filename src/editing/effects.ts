import * as alphaTab from '@coderline/alphatab';
import { type BendShape, bendCurve, type CurvePoint, peakOf } from '../domain/bend';
import {
  DYNAMICS,
  type Dynamic,
  EFFECTS,
  type EffectId,
  harmonicNode,
  needsStrings,
  worksOnDrums,
} from '../domain/effects';
import { ScoreCommand, soundOf } from './commands';
import { dropGraces, graceOf, putGrace } from './grace';

const {
  AccentuationType,
  BendPoint,
  BendType,
  BrushType,
  GraceType,
  HarmonicType,
  SlideInType,
  SlideOutType,
  VibratoType,
} = alphaTab.model;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;

/** Un campo con un valor para este efecto. Los que comparten campo se reemplazan entre sí. */
interface Kind<Target> {
  is(target: Target): boolean;
  /** `notes`: las del cursor, para lo que es del tiempo pero parte de ellas. */
  set(target: Target, on: boolean, notes: Note[]): void;
}

function choice<Target, Key extends keyof Target>(
  key: Key,
  on: Target[Key],
  off: Target[Key],
): Kind<Target> {
  return {
    is: (target) => target[key] === on,
    set: (target, wanted) => {
      target[key] = wanted ? on : off;
    },
  };
}

/** `finish` enlaza la nota con su destino, pero no la suelta cuando ya no corresponde. */
function unhammer(note: Note): void {
  if (note.hammerPullDestination) note.hammerPullDestination.hammerPullOrigin = null;
  note.hammerPullDestination = null;
}
function unslide(note: Note): void {
  if (note.slideTarget) note.slideTarget.slideOrigin = null;
  note.slideTarget = null;
}

const slideOut = (type: alphaTab.model.SlideOutType): Kind<Note> => ({
  is: (note) => note.slideOutType === type,
  set: (note, on) => {
    unslide(note);
    note.slideOutType = on ? type : SlideOutType.None;
    // Una nota no puede ir a la siguiente de dos maneras.
    if (on) {
      unhammer(note);
      note.isHammerPullOrigin = false;
    }
  },
});

/** Una octava sobre la nota pisada. */
const OCTAVE = 12;
const harmonic = (type: alphaTab.model.HarmonicType): Kind<Note> => ({
  is: (note) => note.harmonicType === type,
  set: (note, on) => {
    note.harmonicType = on ? type : HarmonicType.None;
    const node = type === HarmonicType.Natural ? harmonicNode(note.fret) : OCTAVE;
    note.harmonicValue = on ? (node ?? 0) : 0;
  },
});

/** Cómo nombra alphaTab cada forma después de `finish`. Una curva hecha a mano cuenta como bend. */
function shapeOf(note: Note): BendShape | null {
  if (!note.hasBend) return null;
  switch (note.bendType) {
    case BendType.BendRelease:
      return 'bendRelease';
    case BendType.Prebend:
      return 'prebend';
    case BendType.PrebendRelease:
    case BendType.Release:
      return 'prebendRelease';
    default:
      return 'bend';
  }
}

const curveOf = (note: Note): CurvePoint[] | null =>
  note.hasBend ? (note.bendPoints ?? []).map(({ offset, value }) => ({ at: offset, value })) : null;

function setCurve(note: Note, points: readonly CurvePoint[] | null): void {
  note.bendPoints = null;
  note.maxBendPoint = null;
  note.bendType = BendType.None;
  // Con la forma sin decir, `finish` la deduce de los puntos.
  for (const { at, value } of points ?? []) note.addBendPoint(new BendPoint(at, value));
}

const bend = (shape: BendShape): Kind<Note> => ({
  is: (note) => shapeOf(note) === shape,
  // Al cambiar de forma sigue subiendo lo mismo.
  set: (note, on) =>
    setCurve(note, on ? bendCurve(shape, peakOf(curveOf(note) ?? []) || undefined) : null),
});

const trill = (semitones: number): Kind<Note> => ({
  is: (note) => note.isTrill && note.trillValue - soundOf(note) === semitones,
  set: (note, on) => {
    note.trillValue = on ? soundOf(note) + semitones : -1;
  },
});

const NOTE_KINDS = {
  bend: bend('bend'),
  bendRelease: bend('bendRelease'),
  prebend: bend('prebend'),
  prebendRelease: bend('prebendRelease'),
  trill: trill(1),
  trillTone: trill(2),
  hammer: {
    is: (note) => note.isHammerPullOrigin,
    set: (note, on) => {
      unhammer(note);
      note.isHammerPullOrigin = on;
      if (on) {
        unslide(note);
        note.slideOutType = SlideOutType.None;
      }
    },
  },
  slide: slideOut(SlideOutType.Legato),
  shift: slideOut(SlideOutType.Shift),
  outDown: slideOut(SlideOutType.OutDown),
  outUp: slideOut(SlideOutType.OutUp),
  inBelow: choice('slideInType', SlideInType.IntoFromBelow, SlideInType.None),
  inAbove: choice('slideInType', SlideInType.IntoFromAbove, SlideInType.None),
  vibrato: choice('vibrato', VibratoType.Slight, VibratoType.None),
  wideVibrato: choice('vibrato', VibratoType.Wide, VibratoType.None),
  letRing: choice('isLetRing', true, false),
  palmMute: choice('isPalmMute', true, false),
  dead: choice('isDead', true, false),
  ghost: choice('isGhost', true, false),
  staccato: choice('isStaccato', true, false),
  accent: choice('accentuated', AccentuationType.Normal, AccentuationType.None),
  heavyAccent: choice('accentuated', AccentuationType.Heavy, AccentuationType.None),
  tenuto: choice('accentuated', AccentuationType.Tenuto, AccentuationType.None),
  natural: harmonic(HarmonicType.Natural),
  artificial: harmonic(HarmonicType.Artificial),
  pinch: harmonic(HarmonicType.Pinch),
} satisfies Partial<Record<EffectId, Kind<Note>>>;

/** Lo que tarda el rasgueo en cruzar las cuerdas: una fusa. */
const BRUSH_TICKS = 120;
const brush = (type: alphaTab.model.BrushType): Kind<Beat> => ({
  is: (beat) => beat.brushType === type,
  set: (beat, on) => {
    beat.brushType = on ? type : BrushType.None;
    beat.brushDuration = on ? BRUSH_TICKS : 0;
  },
});

const grace = (type: alphaTab.model.GraceType): Kind<Beat> => ({
  is: (beat) => graceOf(beat)?.graceType === type,
  set: (beat, on, notes) => (on ? putGrace(beat, notes, type) : dropGraces(beat)),
});

/** Los que son de todo el tiempo y no de una nota. */
const BEAT_KINDS = {
  grace: grace(GraceType.BeforeBeat),
  graceOnBeat: grace(GraceType.OnBeat),
  tapping: choice('tap', true, false),
  slap: choice('slap', true, false),
  pop: choice('pop', true, false),
  // Hacia abajo, como se mueve la mano: primero suenan las graves.
  brushDown: brush(BrushType.BrushDown),
  brushUp: brush(BrushType.BrushUp),
} satisfies Partial<Record<EffectId, Kind<Beat>>>;

const isOfNote = (id: EffectId): id is keyof typeof NOTE_KINDS => id in NOTE_KINDS;

/** Sin una nota bajo el cursor, el acorde entero. */
const targetsOf = (beat: Beat | undefined, note: Note | undefined): Note[] =>
  note ? [note] : (beat?.notes ?? []);

function isOn(id: EffectId, beat: Beat, notes: Note[]): boolean {
  if (isOfNote(id)) return notes.length > 0 && notes.every((note) => NOTE_KINDS[id].is(note));
  return BEAT_KINDS[id].is(beat);
}

/** Si se puede poner ahí. Quitar siempre se puede. */
function fits(id: EffectId, notes: Note[]): boolean {
  if (!notes.length) return false;
  if (notes.some((note) => note.isPercussion)) return worksOnDrums(id);
  if (needsStrings(id) && !notes.every((note) => note.isStringed)) return false;
  return id !== 'natural' || notes.every((note) => harmonicNode(note.fret) !== null);
}

/** Los que tiene lo que está bajo el cursor, y los que admite. */
export function effectsAt(beat: Beat | undefined, note: Note | undefined) {
  const notes = targetsOf(beat, note);
  const ids = Object.keys(EFFECTS) as EffectId[];
  const on = beat ? ids.filter((id) => isOn(id, beat, notes)) : [];
  return { on, available: ids.filter((id) => on.includes(id) || fits(id, notes)) };
}

/** Lo pone, o lo quita si ya estaba. `null` si no corresponde. */
export function toggleEffect(
  beat: Beat | undefined,
  note: Note | undefined,
  id: EffectId,
): ScoreCommand | null {
  const notes = targetsOf(beat, note);
  if (!beat) return null;
  const on = isOn(id, beat, notes);
  if (!on && !fits(id, notes)) return null;
  const { name } = EFFECTS[id];
  return new ScoreCommand(
    `${on ? 'Quitar' : 'Poner'} ${name.toLowerCase()}`,
    beat.voice.bar,
    () => {
      if (isOfNote(id)) for (const each of notes) NOTE_KINDS[id].set(each, !on, notes);
      else BEAT_KINDS[id].set(beat, !on, notes);
    },
  );
}

/** La curva de la nota del cursor o de la primera del acorde que tenga. */
export function bendAt(beat: Beat | undefined, note: Note | undefined): CurvePoint[] | null {
  const bent = targetsOf(beat, note).find((each) => each.hasBend);
  return bent ? curveOf(bent) : null;
}

/** Cambia la curva de las que ya tienen bend. */
export function setBend(
  beat: Beat | undefined,
  note: Note | undefined,
  points: readonly CurvePoint[],
): ScoreCommand | null {
  const bent = targetsOf(beat, note).filter((each) => each.hasBend);
  if (!beat || !bent.length) return null;
  return new ScoreCommand('Cambiar bend', beat.voice.bar, () => {
    for (const each of bent) setCurve(each, points);
  });
}

/** Desde ese tiempo hasta el próximo cambio de dinámica, como se lee en una partitura. */
export function setDynamic(beat: Beat, dynamic: Dynamic): ScoreCommand | null {
  const before = beat.dynamics;
  if ((before as number) === dynamic) return null;
  const { voice } = beat;
  const beats = voice.bar.staff.bars
    .slice(voice.bar.index)
    .flatMap((bar) => bar.voices[voice.index]?.beats ?? []);
  const start = beats.indexOf(beat);
  const end = beats.findIndex((each, i) => i > start && each.dynamics !== before);
  const name = DYNAMICS.find(([value]) => value === dynamic)?.[1] ?? '';
  return new ScoreCommand(`Dinámica ${name}`, voice.bar, () => {
    for (const each of beats.slice(start, end < 0 ? undefined : end)) {
      each.dynamics = dynamic as unknown as alphaTab.model.DynamicValue;
      // Que se dibuje donde cambia, aunque el archivo trajera sus propias marcas.
      each.showDynamics = undefined;
    }
  });
}
