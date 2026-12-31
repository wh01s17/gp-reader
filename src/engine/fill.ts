import type * as alphaTab from '@coderline/alphatab';
import type { WrongBar } from '../domain/editing';

const QUARTER_TICKS = 960;

/** Nada escrito: el compás está vacío, o solo tiene el silencio que lo llena entero. */
export const isBlank = (beat: alphaTab.model.Beat): boolean => beat.isEmpty || beat.isFullBarRest;

/** Lo que suma la voz y lo que pide el compás, en ticks. */
export function fillOf(voice: alphaTab.model.Voice): { has: number; needs: number } {
  return {
    has: voice.beats.reduce((sum, beat) => sum + (beat.isEmpty ? 0 : beat.displayDuration), 0),
    needs: voice.bar.masterBar.calculateDuration(false),
  };
}

/** Los grupos irregulares pierden hasta un tick por nota al redondear. */
export const isShort = (voice: alphaTab.model.Voice): boolean => {
  const { has, needs } = fillOf(voice);
  return needs - has > voice.beats.length;
};

/** Los vacíos no cuentan: todavía no se escriben. Tampoco los que repiten a otro ni la anacrusa. */
export function wrongBars(staff: alphaTab.model.Staff): WrongBar[] {
  const wrong: WrongBar[] = [];
  for (const bar of staff.bars) {
    if (bar.simileMark || bar.masterBar.isAnacrusis) continue;
    for (const voice of bar.voices) {
      if (voice.beats.every(isBlank)) continue;
      const { has, needs } = fillOf(voice);
      if (Math.abs(has - needs) > voice.beats.length)
        wrong.push({
          track: staff.track.index,
          staff: staff.index,
          bar: bar.index,
          voice: voice.index,
          has: has / QUARTER_TICKS,
          needs: needs / QUARTER_TICKS,
        });
    }
  }
  return wrong;
}
