import * as alphaTab from '@coderline/alphatab';
import { type Accents, accentsOf, type Subdivision } from '../domain/metronome';

const { AlphaTabMetronomeEvent, TimeSignatureEvent } = alphaTab.midi;
type Click = alphaTab.midi.AlphaTabMetronomeEvent;

/** alphaTab toca fuerte el clic cuyo pulso es exactamente 0. */
const STRONG = 0;
/** El primer pulso, sin ser 0. Negativo: por encima, la cuenta previa daría un clic de más. */
const FIRST = -1e-9;

/**
 * Reescribe los clics del metrónomo antes de que el MIDI llegue al sintetizador. alphaTab solo distingue
 * dos fuerzas; superponer clics da tres: acento (fuerte y suave), pulso (dos suaves) y subdivisión (uno).
 *
 * La cuenta previa se calcula con el primer clic desde donde se empieza: su pulso dice cuánto falta para
 * caer en la rejilla. Por eso el primero de cada instante dice la verdad y las subdivisiones llevan un
 * pulso con decimales.
 */
export function placeClicks(
  midi: alphaTab.midi.MidiFile,
  subdivision: Subdivision,
  accents: Accents,
): void {
  const events = midi.tracks[0]?.events;
  if (!events) return;
  const written = [...events];
  const meters = written.filter((event) => event instanceof TimeSignatureEvent);
  const beats = written.filter((event) => event instanceof AlphaTabMetronomeEvent);
  const end = written.at(-1)?.tick ?? 0;

  const clicks: Click[] = [];
  let at = 0;
  beats.forEach((beat, i) => {
    const { tick, metronomeNumerator: count, metronomeDurationInTicks: length } = beat;
    while ((meters[at + 1]?.tick ?? Number.POSITIVE_INFINITY) <= tick) at++;
    const click = (when: number, beatInBar: number) =>
      clicks.push(new AlphaTabMetronomeEvent(0, when, beatInBar, length, 0));

    const meter = {
      numerator: meters[at]?.numerator ?? 4,
      denominator: 2 ** (meters[at]?.denominatorIndex ?? 2),
    };
    const accented = accentsOf(meter, accents).includes(count);
    click(tick, count || FIRST);
    click(tick, accented ? STRONG : FIRST);

    const next = beats[i + 1];
    const until = next?.tick ?? Math.min(end, tick + length);
    for (let part = 1; part < subdivision; part++) {
      const when = tick + Math.round((length * part) / subdivision);
      if (when >= until) break;
      click(when, (next?.metronomeNumerator ?? 0) - (until - when) / length);
    }
  });

  // En orden y de una pasada: insertarlos de a uno recorre toda la canción cada vez.
  events.length = 0;
  let placed = 0;
  for (const event of written) {
    if (event instanceof AlphaTabMetronomeEvent) continue;
    for (let click = clicks[placed]; click && click.tick <= event.tick; click = clicks[++placed])
      events.push(click);
    events.push(event);
  }
  for (const click of clicks.slice(placed)) events.push(click);
}
