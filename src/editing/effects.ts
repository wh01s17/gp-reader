import * as alphaTab from '@coderline/alphatab';
import {
  DYNAMICS,
  type Dynamic,
  EFFECTS,
  type EffectId,
  harmonicNode,
  needsStrings,
} from '../domain/effects';
import { ScoreCommand } from './commands';

const { AccentuationType, BrushType, HarmonicType, SlideInType, SlideOutType, VibratoType } =
  alphaTab.model;
type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;

/** Un campo con un valor para este efecto. Los que comparten campo se reemplazan entre sí. */
interface Kind<Target> {
  is(target: Target): boolean;
  set(target: Target, on: boolean): void;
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

const NOTE_KINDS = {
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

/** Los que son de todo el tiempo y no de una nota. */
const BEAT_KINDS = {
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
      if (isOfNote(id)) for (const each of notes) NOTE_KINDS[id].set(each, !on);
      else BEAT_KINDS[id].set(beat, !on);
    },
  );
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
