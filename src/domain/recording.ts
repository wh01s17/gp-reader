import type { PlayedBar } from './types';

/** Un momento de la grabación y el lugar de la canción que suena ahí. */
export interface SyncPoint {
  bar: number;
  /** Cuántas veces sonó antes ese compás, por las repeticiones. */
  pass: number;
  /** Dentro del compás, de 0 a 1. */
  at: number;
  ms: number;
}

/** Una grabación de la canción, para tocar encima. */
export interface Recording {
  name: string;
  bytes: Uint8Array<ArrayBuffer>;
  points: SyncPoint[];
}

/** Lo que se aparta un dedo que marca el compás: menos que esto no es un cambio de tempo. */
const TAP_ERROR = 45;

/**
 * Las marcas que hacen falta: entre dos, el tempo se supone parejo. Quien marca a mano se adelanta y se atrasa, y
 * seguirlo marca por marca haría temblar el cursor.
 */
function needed(marks: { tick: number; ms: number }[]): number[] {
  const kept = new Set([0, marks.length - 1]);
  const split = (from: number, to: number): void => {
    const [a, b] = [marks[from], marks[to]];
    if (!a || !b || to - from < 2) return;
    let worst = from;
    let away = TAP_ERROR;
    for (let i = from + 1; i < to; i++) {
      const mark = marks[i];
      if (!mark) continue;
      const line = a.ms + ((mark.tick - a.tick) / (b.tick - a.tick)) * (b.ms - a.ms);
      if (Math.abs(mark.ms - line) <= away) continue;
      away = Math.abs(mark.ms - line);
      worst = i;
    }
    if (worst === from) return;
    kept.add(worst);
    split(from, worst);
    split(worst, to);
  };
  split(0, marks.length - 1);
  return [...kept].filter((i) => marks[i]).sort((x, y) => x - y);
}

/** `marks`: en qué milisegundo empieza cada compás, en el orden en que suenan. */
export function pointsFrom(marks: readonly number[], played: readonly PlayedBar[]): SyncPoint[] {
  const timed = marks
    .slice(0, played.length)
    .map((ms, i) => ({ ms: Math.max(0, Math.round(ms)), tick: played[i]?.start ?? 0 }));
  return needed(timed).map((i) => {
    const bar = played[i]?.barIndex ?? 0;
    const pass = played.slice(0, i).filter((each) => each.barIndex === bar).length;
    return { bar, pass, at: 0, ms: timed[i]?.ms ?? 0 };
  });
}

/** Antes o después, todo junto. */
export const shifted = (points: readonly SyncPoint[], ms: number): SyncPoint[] =>
  points.map((point) => ({ ...point, ms: Math.max(0, point.ms + ms) }));

/** 1:02,3 */
export function momentText(ms: number): string {
  const tenths = Math.floor(Math.max(0, ms) / 100);
  const seconds = String(Math.floor(tenths / 10) % 60).padStart(2, '0');
  return `${Math.floor(tenths / 600)}:${seconds},${tenths % 10}`;
}
