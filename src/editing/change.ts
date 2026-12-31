import type * as alphaTab from '@coderline/alphatab';
import type { EditContext } from '../engine/editable';
import { farLinks, relink } from '../engine/relink';

type Staff = alphaTab.model.Staff;
type Fields = Record<string, unknown>;

/** Lo que un comando puede tocar. Sin límites, los pentagramas enteros. */
export interface Scope {
  staves: Staff[];
  /** Primer y último compás cuyas notas pueden cambiar. */
  from?: number;
  to?: number;
}

/** `finish` los crea de nuevo cada vez: que cambien no significa que cambió la música. */
const REBUILT = new Set(['tupletGroup', 'graceGroup', 'effectSlur', 'effectSlurSegment']);
/** Índice interno de alphaTab que `finish` siempre rehace. */
const SKIPPED = new Set(['_beatLookup']);

const copy = (value: unknown): unknown => {
  if (Array.isArray(value)) return [...value];
  if (value instanceof Map) return new Map(value);
  if (value instanceof Set) return new Set(value);
  return value;
};

function same(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b))
    return a.length === b.length && a.every((item, i) => Object.is(item, b[i]));
  if (a instanceof Map && b instanceof Map)
    return a.size === b.size && [...a].every(([key, item]) => Object.is(item, b.get(key)));
  if (a instanceof Set && b instanceof Set)
    return a.size === b.size && [...a].every((item) => b.has(item));
  return false;
}

/** Todo lo que un comando sobre esos pentagramas, o `finish` después, podría tocar. */
function* partsOf(
  { score }: EditContext,
  { staves, from = 0, to = Number.POSITIVE_INFINITY }: Scope,
): Generator<object> {
  yield score;
  for (const bar of score.masterBars) {
    yield bar;
    yield* bar.tempoAutomations;
  }
  for (const track of score.tracks) {
    yield track;
    yield track.playbackInfo;
    yield* track.staves;
  }
  // Un calderón se contagia a los tiempos de las demás pistas que caen en el mismo lugar.
  const held = score.masterBars.filter((bar) => bar.fermata?.size).map((bar) => bar.index);
  for (const staff of score.tracks.flatMap((track) => track.staves))
    if (!staves.includes(staff))
      for (const index of held)
        for (const voice of staff.bars[index]?.voices ?? []) yield* voice.beats;
  for (const staff of staves)
    for (const bar of staff.bars) {
      yield bar;
      if (bar.index < from || bar.index > to) continue;
      for (const voice of bar.voices) {
        yield voice;
        for (const beat of voice.beats) {
          yield beat;
          yield* beat.automations;
          yield* beat.whammyBarPoints ?? [];
          for (const note of beat.notes) {
            yield note;
            yield* note.bendPoints ?? [];
          }
        }
      }
    }
}

function capture(context: EditContext, scope: Scope): Map<object, Fields> {
  const all = new Map<object, Fields>();
  for (const part of partsOf(context, scope)) all.set(part, fieldsOf(part as Fields));
  return all;
}

function fieldsOf(part: Fields): Fields {
  const fields: Fields = {};
  for (const key in part)
    if (Object.hasOwn(part, key) && !SKIPPED.has(key)) fields[key] = copy(part[key]);
  return fields;
}

interface Difference {
  target: object;
  before: Fields;
  after: Fields;
}

/** Contra la canción misma y no contra otra copia: en un tema largo, copiarla es la mitad de lo que tarda una nota. */
function compare(before: Map<object, Fields>, parts: Iterable<object>): Difference[] {
  const differences: Difference[] = [];
  const seen = new Set<object>();
  for (const target of parts) {
    if (seen.has(target)) continue;
    seen.add(target);
    const live = target as Fields;
    const old = before.get(target);
    // Lo que se creó o se quitó se guarda entero: fuera del documento nadie lo mantiene al día.
    if (!old) {
      const whole = fieldsOf(live);
      differences.push({ target, before: whole, after: whole });
      continue;
    }
    let change: Difference | null = null;
    for (const key in live) {
      if (!Object.hasOwn(live, key) || SKIPPED.has(key) || same(old[key], live[key])) continue;
      change ??= { target, before: {}, after: {} };
      change.before[key] = old[key];
      change.after[key] = copy(live[key]);
    }
    if (change) differences.push(change);
  }
  for (const [target, old] of before)
    if (!seen.has(target)) differences.push({ target, before: old, after: old });
  return differences;
}

/**
 * Los campos que cambiaron, con su valor de antes y de después. `finish` también toca las notas vecinas
 * (ligaduras, enlaces, let ring): por eso se compara el resultado en vez de anotar solo lo pedido.
 */
export class Change {
  readonly #differences: Difference[];

  private constructor(differences: Difference[]) {
    this.#differences = differences;
  }

  /** Hace el cambio y lo anota. `null` si la música quedó igual. */
  static record(context: EditContext, scope: Scope, mutate: () => void): Change | null {
    const before = capture(context, scope);
    const far = new Map(scope.staves.map((staff) => [staff, farLinks(staff)]));
    try {
      mutate();
      for (const staff of scope.staves) relink(staff, far.get(staff) ?? new Set());
      context.score.finish(context.settings);
    } catch (error) {
      restore(before);
      context.score.finish(context.settings);
      throw error;
    }
    const differences = compare(before, partsOf(context, scope));
    const real = differences.some(
      ({ before: old, after: now }) =>
        old === now || Object.keys(now).some((key) => !REBUILT.has(key)),
    );
    return real ? new Change(differences) : null;
  }

  undo(context: EditContext): void {
    restore(this.#differences.map(({ target, before }) => [target, before]));
    context.score.finish(context.settings);
  }

  redo(context: EditContext): void {
    restore(this.#differences.map(({ target, after }) => [target, after]));
    context.score.finish(context.settings);
  }
}

function restore(states: Iterable<[object, Fields]>): void {
  // Copias: la próxima edición no debe cambiar lo anotado.
  for (const [target, fields] of states)
    for (const [key, value] of Object.entries(fields)) (target as Fields)[key] = copy(value);
}
