import { fretWire } from '../../domain/fretboard';
import type { NeckGeometry } from '../instruments/neckGeometry';
import { notesBetween, type RiffNote, trailOf } from './riff';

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

type Line = [x1: number, y1: number, x2: number, y2: number];

/** Lo que no cambia de un cuadro a otro. Prepararlo una vez es lo que deja el camino fluido en un equipo modesto. */
export interface Stage {
  scene: Scene;
  /** Un pulso cruza el camino de un extremo al otro. */
  from: number;
  to: number;
  pulse: CanvasGradient | string;
  shades: string[];
  numbers: Map<string, HTMLCanvasElement>;
}

/** Un degradado con la opacidad que tiene el color en cada punto, de 0 a 1. */
function shade(
  context: CanvasRenderingContext2D,
  [x1, y1, x2, y2]: Line,
  shades: string[],
  alphaAt: (part: number) => number,
) {
  const gradient = context.createLinearGradient(x1, y1, x2, y2);
  for (let i = 0; i <= 8; i++)
    gradient.addColorStop(i / 8, shades[Math.round(alphaAt(i / 8) * 100)] ?? 'transparent');
  return gradient;
}

/** El texto queda a la izquierda: bajo él, un pulso solo se ve cerca del mástil. */
const pulseShade = (
  context: CanvasRenderingContext2D,
  width: number,
  shades: string[],
  least: number,
) =>
  shade(context, [width * 0.42, 0, width * 0.6, 0], shades, (part) =>
    Math.max(smooth(0, 1, part), least),
  );

/** `still` es otro lienzo, debajo: los trastes no se mueven y se dibujan solo aquí. */
export function prepareStage(
  context: CanvasRenderingContext2D,
  still: CanvasRenderingContext2D,
  scene: Scene,
): Stage {
  const { width, left, top, neck, narrow, lane } = scene;
  const end = vanishingPoint(scene);
  const shades = Array.from(
    { length: 101 },
    (_, alpha) => `color-mix(in srgb, ${lane} ${alpha}%, transparent)`,
  );
  const xs = Array.from(
    { length: neck.frets + 1 },
    (_, fret) => left + neck.x(fret ? fretWire(fret, neck.frets) : 0),
  );
  const far = narrow ? 0.1 : 1 / 17;
  const fade = (x: number, y: number, scale: number) => {
    const beside = narrow ? 1 : smooth(width * 0.42, width * 0.6, x);
    return Math.max(beside, smooth(top - 70, top, y) * 0.8) * smooth(0.1, 0.5, scale);
  };
  const lines = xs.map(
    (x): Line => [x, top, end.x + (x - end.x) * far, end.y + (top - end.y) * far],
  );
  const styled = (line: Line) =>
    shade(still, line, shades, (part) =>
      fade(
        line[0] + (line[2] - line[0]) * part,
        line[1] + (line[3] - line[1]) * part,
        1 + (far - 1) * part,
      ),
    );
  // Con poco ancho las líneas solo se apagan con la altura: un degradado sirve para todas.
  const wires = narrow
    ? [{ style: styled([0, top, 0, end.y + (top - end.y) * far]), lines }]
    : lines.map((line) => ({ style: styled(line), lines: [line] }));
  for (const wire of wires) {
    still.strokeStyle = wire.style;
    still.beginPath();
    for (const [x1, y1, x2, y2] of wire.lines) {
      still.moveTo(x1, y1);
      still.lineTo(x2, y2);
    }
    still.stroke();
  }
  return {
    scene,
    from: xs[0] ?? 0,
    to: xs.at(-1) ?? 0,
    pulse: narrow ? lane : pulseShade(context, width, shades, 0),
    shades,
    numbers: new Map(),
  };
}

const NUMBER = { width: 28, height: 20 };

/** El número de un traste como imagen. Escribirlo de un tamaño distinto en cada cuadro es lo más caro del camino. */
function numberOf({ scene, numbers }: Stage, fret: number, ink: string, ratio: number) {
  const key = `${fret} ${ink}`;
  const known = numbers.get(key);
  if (known) return known;
  const image = document.createElement('canvas');
  image.width = NUMBER.width * ratio;
  image.height = NUMBER.height * ratio;
  const context = image.getContext('2d');
  if (context) {
    context.scale(ratio, ratio);
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.font = `700 14px ${scene.font}`;
    context.fillStyle = ink;
    context.fillText(String(fret), NUMBER.width / 2, NUMBER.height / 2);
  }
  numbers.set(key, image);
  return image;
}

/** Dibuja el camino por donde vienen las notas hacia el mástil, con los trastes en perspectiva. */
export function drawHighway(
  context: CanvasRenderingContext2D,
  stage: Stage,
  notes: RiffNote[],
  beat: number,
) {
  const { scene, shades } = stage;
  const { width, height, left, top, neck, narrow } = scene;
  const end = vanishingPoint(scene);
  context.clearRect(0, 0, width, height);

  const scaleAt = (beats: number) => 1 / (1 + Math.max(0, beats) * 0.5);
  const px = (x: number, scale: number) => end.x + (x - end.x) * scale;
  const py = (scale: number) => end.y + (top - end.y) * scale;

  // Una línea por pulso: es lo que deja ver la velocidad.
  for (let b = Math.ceil(beat); b < beat + AHEAD; b++) {
    const scale = scaleAt(b - beat);
    const y = py(scale);
    context.globalAlpha = smooth(0.1, 0.5, scale);
    if (context.globalAlpha < 0.02) continue;
    const least = narrow ? 0 : smooth(top - 70, top, y) * 0.8;
    context.strokeStyle = least ? pulseShade(context, width, shades, least) : stage.pulse;
    context.lineWidth = b % 4 === 0 ? 2.5 : 1;
    context.beginPath();
    context.moveTo(px(stage.from, scale), y);
    context.lineTo(px(stage.to, scale), y);
    context.stroke();
  }

  // Las que ya sonaron siguen aquí mientras su estela termina de entrar al mástil.
  const longest = FALL + Math.max(0, ...notes.map(trailOf));
  const shown = notesBetween(notes, beat - longest, beat + AHEAD).sort((a, b) => b.at - a.at);
  for (const note of shown) {
    const color = scene.colors[note.string - 1] ?? scene.lane;
    const x = left + neck.fretX(note.fret);
    const beats = note.at - beat;
    const visible = smooth(AHEAD, AHEAD - 3, beats);
    const scale = scaleAt(beats - FALL);
    const falling = Math.min(1, Math.max(0, 1 - beats / FALL));
    const y = py(scale) + falling * neck.stringY(note.string);
    const half = neck.radius * 1.25 * scale;

    const trail = beats - FALL + trailOf(note);
    if (note.length >= 1 && trail > 0) {
      const far = scaleAt(trail);
      context.globalAlpha = 0.35 * visible;
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(px(x - neck.radius * 0.5, scale), py(scale));
      context.lineTo(px(x + neck.radius * 0.5, scale), py(scale));
      context.lineTo(px(x + neck.radius * 0.5, far), py(far));
      context.lineTo(px(x - neck.radius * 0.5, far), py(far));
      context.fill();
    }
    // En el mástil la reemplaza la marca de su traste.
    if (beats <= 0) continue;
    context.globalAlpha = visible;
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(px(x, scale) - half, y - half * 0.8, half * 2, half * 1.6, half * 0.45);
    context.fill();
    if (scale > 0.4) {
      context.globalAlpha = visible * smooth(0.4, 0.6, scale);
      const ink = scene.inks[note.string - 1] ?? scene.lane;
      const [w, h] = [NUMBER.width * scale, NUMBER.height * scale];
      const image = numberOf(stage, note.fret, ink, context.getTransform().a);
      context.drawImage(image, px(x, scale) - w / 2, y + scale - h / 2, w, h);
    }
  }
  context.globalAlpha = 1;
}
