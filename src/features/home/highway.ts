import { fretWire } from '../../domain/fretboard';
import type { NeckGeometry } from '../instruments/neckGeometry';
import { notesBetween, type RiffNote } from './riff';

/** Pulsos que se ven venir, y los que tarda una nota en caer del camino a su cuerda. */
const AHEAD = 11;
const FALL = 0.16;

export interface Scene {
  width: number;
  height: number;
  /** Esquina del mástil dentro del lienzo. */
  left: number;
  top: number;
  neck: NeckGeometry;
  /** Por cuerda, el de sus notas y el del número que llevan. */
  colors: string[];
  inks: string[];
  lane: string;
  font: string;
  /** Con poco ancho el texto va encima y no al lado: el camino ocupa todo el ancho bajo él. */
  narrow: boolean;
  /** Dónde termina el texto. */
  horizon: number;
}

const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** El punto donde se juntan los trastes, sobre la zona donde se toca el riff. */
export function vanishingPoint({ left, top, neck, narrow, horizon }: Scene) {
  // El fondo del camino se apaga antes de llegar al punto: puede quedar un poco bajo el texto.
  return narrow
    ? { x: left + neck.x(0.5), y: horizon - (top - horizon) * 0.08 }
    : { x: left + neck.x(0.73), y: Math.max(70, top * 0.16) };
}

/** Dibuja el camino por donde vienen las notas hacia el mástil, con los trastes en perspectiva. */
export function drawHighway(
  context: CanvasRenderingContext2D,
  scene: Scene,
  notes: RiffNote[],
  beat: number,
) {
  const { width, height, left, top, neck, narrow } = scene;
  const end = vanishingPoint(scene);
  context.clearRect(0, 0, width, height);

  const scaleAt = (beats: number) => 1 / (1 + Math.max(0, beats) * 0.5);
  const px = (x: number, scale: number) => end.x + (x - end.x) * scale;
  const py = (scale: number) => end.y + (top - end.y) * scale;
  // Las líneas se apagan hacia el fondo y donde está el texto.
  const fade = (x: number, scale: number) => {
    const y = py(scale);
    const beside = narrow ? 1 : smooth(width * 0.42, width * 0.6, x);
    return Math.max(beside, smooth(top - 70, top, y) * 0.8) * smooth(0.1, 0.5, scale);
  };
  const segment = (x1: number, s1: number, x2: number, s2: number) => {
    const alpha = fade(px((x1 + x2) / 2, (s1 + s2) / 2), (s1 + s2) / 2);
    if (alpha < 0.02) return;
    context.globalAlpha = alpha;
    context.beginPath();
    context.moveTo(px(x1, s1), py(s1));
    context.lineTo(px(x2, s2), py(s2));
    context.stroke();
  };

  const wires = Array.from(
    { length: neck.frets + 1 },
    (_, fret) => left + neck.x(fret ? fretWire(fret, neck.frets) : 0),
  );
  context.strokeStyle = scene.lane;
  context.lineWidth = 1;
  if (narrow) {
    // Aquí las líneas solo se apagan con la altura: un trazo con degradado en vez de cien, por el teléfono.
    const far = 0.1;
    const shade = context.createLinearGradient(0, py(far), 0, top);
    for (let i = 0; i <= 8; i++) {
      const alpha = Math.round(fade(0, far + ((1 - far) * i) / 8) * 100);
      shade.addColorStop(i / 8, `color-mix(in srgb, ${scene.lane} ${alpha}%, transparent)`);
    }
    context.strokeStyle = shade;
    context.beginPath();
    for (const wire of wires) {
      context.moveTo(px(wire, 1), py(1));
      context.lineTo(px(wire, far), py(far));
    }
    context.stroke();
    context.strokeStyle = scene.lane;
  } else {
    for (const wire of wires)
      for (let i = 0; i < 16; i++) segment(wire, 1 - i / 17, wire, 1 - (i + 1) / 17);
  }
  // Una línea por pulso: es lo que deja ver la velocidad.
  for (let b = Math.ceil(beat); b < beat + AHEAD; b++) {
    const scale = scaleAt(b - beat);
    context.lineWidth = b % 4 === 0 ? 2.5 : 1;
    if (narrow) segment(wires[0] ?? 0, scale, wires.at(-1) ?? 0, scale);
    else
      for (let i = 1; i < wires.length; i++)
        segment(wires[i - 1] ?? 0, scale, wires[i] ?? 0, scale);
  }

  const coming = notesBetween(notes, beat, beat + AHEAD).sort((a, b) => b.at - a.at);
  for (const note of coming) {
    const color = scene.colors[note.string - 1] ?? scene.lane;
    const x = left + neck.fretX(note.fret);
    const beats = note.at - beat;
    const visible = smooth(AHEAD, AHEAD - 3, beats);
    const scale = scaleAt(beats - FALL);
    const falling = Math.min(1, Math.max(0, 1 - beats / FALL));
    const y = py(scale) + falling * neck.stringY(note.string);
    const half = neck.radius * 1.25 * scale;

    if (note.length >= 1) {
      const far = scaleAt(beats - FALL + note.length * 0.85);
      context.globalAlpha = 0.35 * visible;
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(px(x - neck.radius * 0.5, scale), py(scale));
      context.lineTo(px(x + neck.radius * 0.5, scale), py(scale));
      context.lineTo(px(x + neck.radius * 0.5, far), py(far));
      context.lineTo(px(x - neck.radius * 0.5, far), py(far));
      context.fill();
    }
    context.globalAlpha = visible;
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(px(x, scale) - half, y - half * 0.8, half * 2, half * 1.6, half * 0.45);
    context.fill();
    if (scale > 0.4) {
      context.globalAlpha = visible * smooth(0.4, 0.6, scale);
      context.fillStyle = scene.inks[note.string - 1] ?? scene.lane;
      context.font = `700 ${14 * scale}px ${scene.font}`;
      context.fillText(String(note.fret), px(x, scale), y + scale);
    }
  }
  context.globalAlpha = 1;
}
