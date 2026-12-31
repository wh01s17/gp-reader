import type * as alphaTab from '@coderline/alphatab';
import {
  type EditCursor,
  missingIn,
  type PickedPlace,
  type Span,
  VOICES,
  type WrongBar,
} from '../domain/editing';

type BarBounds = alphaTab.rendering.BarBounds;
type BeatBounds = alphaTab.rendering.BeatBounds;

/** Lo que mide el cursor alrededor de un número de la tablatura, en espacios entre cuerdas. */
const WIDTH = 1.5;

const isTab = (bar: BarBounds) => bar.staffId === 'tab';
/** Los de esa voz. Vacía en ese compás, no se dibuja y no tiene medidas. */
const beatsIn = (bar: BarBounds, voice: number): BeatBounds[] =>
  bar.beats.filter((beat) => beat.beat.voice.index === voice);

/** Desde qué ancho cabe «falta 1 negra» en un compás. Más angosto, solo cuántas negras. */
const ROOM_FOR_TEXT = 84;

/** Una nota fantasma del pentagrama, en espacios entre líneas. */
const HEAD = { width: 1.35, height: 1.1 };

/** El cursor de edición y las marcas de los compases mal medidos, dibujados sobre la hoja. */
export class EditCursorLayer {
  readonly #api: alphaTab.AlphaTabApi;
  readonly #host: HTMLElement;
  readonly #layer = document.createElement('div');
  readonly #mark = document.createElement('div');
  readonly #line = document.createElement('div');
  #cursor: EditCursor | null = null;
  #chosen: Span | null = null;
  #wrong: WrongBar[] = [];

  constructor(api: alphaTab.AlphaTabApi, host: HTMLElement) {
    this.#api = api;
    this.#host = host;
    this.#layer.className = 'edit-layer';
    this.#layer.setAttribute('aria-hidden', 'true');
    this.#mark.className = 'edit-cursor';
    this.#line.className = 'edit-line';
  }

  get cursor(): EditCursor | null {
    return this.#cursor;
  }

  /** El tiempo bajo el cursor; en el lugar libre, el último del compás. */
  get beat(): alphaTab.model.Beat | null {
    if (!this.#cursor) return null;
    const { track, staff, bar, voice, beat } = this.#cursor;
    const beats = this.#api.score?.tracks[track]?.staves[staff]?.bars[bar]?.voices[voice]?.beats;
    return beats?.[beat] ?? beats?.at(-1) ?? null;
  }

  show(cursor: EditCursor | null, chosen: Span | null = null): void {
    this.#cursor = cursor && { ...cursor };
    this.#chosen = cursor && chosen;
    this.#draw();
  }

  /** También después de cada dibujo de la hoja: los compases pudieron moverse. */
  markWrong(wrong: WrongBar[]): void {
    this.#wrong = wrong;
    this.#draw();
  }

  #draw(): void {
    const surface = this.#host.querySelector('.at-surface');
    if (!surface || !(this.#cursor || this.#wrong.length)) {
      this.#layer.remove();
      return;
    }
    // Sin medidas todavía: queda lo que había hasta el próximo dibujo.
    if (!this.#api.boundsLookup) return;
    if (this.#layer.parentElement !== surface) surface.append(this.#layer);
    this.#layer.replaceChildren(...this.#wrong.flatMap((bar) => this.#drawWrong(bar)));
    if (this.#cursor && this.#chosen) this.#drawChosen(this.#cursor, this.#chosen);
    if (this.#cursor) this.#drawCursor(this.#cursor);
  }

  /** Lleva la vista al cursor si quedó fuera. */
  reveal(): void {
    if (this.#mark.isConnected) this.#mark.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  #barsAt(index: number, { track, staff }: { track: number; staff: number }): BarBounds[] {
    const bars = this.#api.boundsLookup?.findMasterBarByIndex(index)?.bars ?? [];
    return bars.filter(({ bar }) => bar.staff.index === staff && bar.staff.track.index === track);
  }

  #drawWrong(wrong: WrongBar): HTMLElement[] {
    return this.#barsAt(wrong.bar, wrong).map(({ visualBounds }) => {
      const band = document.createElement('div');
      band.className = 'edit-wrong';
      const { x, y, w, h } = visualBounds;
      // Un poco más abajo, para no tachar los números de la cuerda grave.
      place(band, x + 1, y - 9, w - 2, h + 21);
      const label = document.createElement('span');
      const { has, needs } = wrong;
      label.textContent =
        w < ROOM_FOR_TEXT
          ? `${has < needs ? '−' : '+'}${Math.round(Math.abs(needs - has) * 100) / 100}`
          : missingIn(wrong);
      band.append(label);
      return band;
    });
  }

  /** Una banda por compás, de la primera nota elegida a la última. */
  #drawChosen(cursor: EditCursor, { from, to }: Span): void {
    for (let index = from.bar; index <= to.bar; index++)
      for (const bar of this.#barsAt(index, cursor)) {
        const beats = beatsIn(bar, cursor.voice).filter(
          ({ beat }) =>
            !beat.isEmpty &&
            (index > from.bar || beat.index >= from.beat) &&
            (index < to.bar || beat.index <= to.beat),
        );
        const [first] = beats;
        const last = beats.at(-1);
        if (!first || !last) continue;
        const band = document.createElement('div');
        band.className = 'edit-chosen';
        const { y, h } = bar.visualBounds;
        const half = bar.lineSpacing;
        place(
          band,
          first.onNotesX - half,
          y - 6,
          last.onNotesX - first.onNotesX + 2 * half,
          h + 12,
        );
        this.#layer.append(band);
      }
  }

  #drawCursor(cursor: EditCursor): void {
    const { bar: index, beat, string, on, line } = cursor;
    const bars = this.#barsAt(index, cursor);
    const target = bars.find((bar) => isTab(bar) === (on === 'tab')) ?? bars[0];
    if (!target) return;
    const beats = beatsIn(target, cursor.voice);
    const found = beats.find((bounds) => bounds.beat.index === beat);
    const last = beats.at(-1);
    const { x: left, w: wide } = target.visualBounds;
    // Una voz vacía empieza donde empieza la primera.
    let x = found?.onNotesX ?? beatsIn(target, 0)[0]?.onNotesX ?? left + wide / 2;
    if (!found && last) {
      // Entre el último tiempo y la barra, sin salirse del compás.
      const end = left + wide;
      x = Math.min(end - target.lineSpacing, (last.onNotesX + end) / 2);
      x = Math.max(x, last.onNotesX + target.lineSpacing * WIDTH);
    }
    const first = bars.reduce((a, b) => (b.visualBounds.y < a.visualBounds.y ? b : a));
    const lowest = bars.reduce((a, b) => (b.visualBounds.y > a.visualBounds.y ? b : a));
    const top = first.visualBounds.y - 6;
    place(this.#line, x, top, 0, lowest.visualBounds.y + lowest.visualBounds.h + 6 - top);
    this.#layer.append(this.#line);
    const space = target.lineSpacing;
    const size = space * WIDTH;
    this.#mark.classList.toggle('on-staff', !isTab(target));
    if (isTab(target))
      place(this.#mark, x - size / 2, target.getLineY(string - 1) - size / 2, size, size);
    else {
      const middle = (at: number) => target.firstLineY + (at * space) / 2;
      const { width, height } = HEAD;
      place(
        this.#mark,
        x - (width * space) / 2,
        middle(line) - (height * space) / 2,
        width * space,
        height * space,
      );
      for (const at of ledgerLines(line)) {
        const ledger = document.createElement('div');
        ledger.className = 'edit-ledger';
        place(ledger, x - space, middle(at), space * 2, 0);
        this.#layer.append(ledger);
      }
    }
    this.#layer.append(this.#mark);
  }

  /** El lugar de la hoja en ese punto de la ventana. */
  pick(clientX: number, clientY: number): PickedPlace | null {
    const box = this.#host.querySelector('.at-surface')?.getBoundingClientRect();
    const lookup = this.#api.boundsLookup;
    if (!box || !lookup) return null;
    const x = clientX - box.left;
    const y = clientY - box.top;
    const within = (from: number, size: number, at: number) => at >= from && at <= from + size;
    const system = lookup.staffSystems.find(({ realBounds }) =>
      within(realBounds.y, realBounds.h, y),
    );
    const master = system?.bars.find(({ realBounds }) => within(realBounds.x, realBounds.w, x));
    const away = ({ visualBounds }: BarBounds) =>
      Math.max(visualBounds.y - y, y - visualBounds.y - visualBounds.h, 0);
    const target = master?.bars.toSorted((a, b) => away(a) - away(b))[0];
    if (!target) return null;
    const beatAt = (voice: number): { beat: number; exact: boolean } => {
      const beats = beatsIn(target, voice);
      const away = ({ onNotesX }: BeatBounds) => Math.abs(x - onNotesX);
      const near = beats.toSorted((a, b) => away(a) - away(b))[0];
      if (!near) return { beat: 0, exact: false };
      // Bien pasado el último tiempo, el lugar libre: si no lo hay, el editor vuelve al último.
      const reach = target.lineSpacing * WIDTH;
      const past = near === beats.at(-1) && x > near.onNotesX + reach * 1.5;
      return {
        beat: near.beat.index + (past ? 1 : 0),
        exact: away(near) <= reach,
      };
    };
    const voice = this.#cursor?.voice ?? 0;
    const { bar } = target;
    const lines = bar.staff.tuning.length;
    const spaces = (y - target.firstLineY) / target.lineSpacing;
    const tab = isTab(target);
    return {
      track: bar.staff.track.index,
      staff: bar.staff.index,
      bar: bar.index,
      voice,
      ...beatAt(voice),
      others: Array.from({ length: VOICES }, (_, i) => ({ voice: i, ...beatAt(i) })).filter(
        (each) => each.voice !== voice,
      ),
      string: tab
        ? Math.min(lines, Math.max(1, Math.round(spaces) + 1))
        : (this.#cursor?.string ?? 1),
      on: tab ? 'tab' : 'staff',
      line: tab ? (this.#cursor?.line ?? 4) : Math.round(spaces * 2),
    };
  }
}

/** Las adicionales que hacen falta para llegar hasta ahí. */
function ledgerLines(line: number): number[] {
  const lines: number[] = [];
  for (let at = -2; at >= line; at -= 2) lines.push(at);
  for (let at = 10; at <= line; at += 2) lines.push(at);
  return lines;
}

function place(element: HTMLElement, x: number, y: number, width: number, height: number): void {
  Object.assign(element.style, {
    left: `${x}px`,
    top: `${y}px`,
    width: `${width}px`,
    height: `${height}px`,
  });
}
