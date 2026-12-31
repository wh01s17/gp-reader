<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue';
import { useSession } from '../../app/session';
import { MIN_FRETS } from '../../domain/fretboard';
import { finishOf, finishVariables } from '../../domain/neckFinish';
import { pitchName } from '../../domain/pitch';
import { themeOf } from '../../domain/themes';
import { gsap, reducedMotion } from '../../ui/motion';
import { useSize } from '../../ui/useSize';
import { VibratingString } from '../../ui/VibratingString';
import NeckBoard from '../instruments/NeckBoard.vue';
import { GUTTER, neckGeometry } from '../instruments/neckGeometry';
import { stringColor } from '../instruments/stringColor';
import { drawHighway, prepareStage, type Scene, type Stage, vanishingPoint } from './highway';
import { notesBetween, RIFF_TEMPO, riff, SHORT_NECK } from './riff';

const props = defineProps<{ dragging: boolean; speed: number; playing: boolean }>();
const emit = defineEmits<{ hit: [string: number] }>();
const { store } = useSession();

/** De la cuerda 1 a la 6. */
const TUNING = [64, 59, 55, 50, 45, 40];

const root = useTemplateRef<HTMLDivElement>('root');
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
const wires = useTemplateRef<HTMLCanvasElement>('wires');
const sky = useTemplateRef<HTMLDivElement>('sky');
const glow = useTemplateRef<HTMLDivElement>('glow');
const lines = useTemplateRef<SVGGElement[]>('lines');
const marks = useTemplateRef<SVGGElement[]>('marks');
const { width, height } = useSize(root);
/** En un teléfono, menos trastes: con más, no se distinguen. */
const frets = computed(() => {
  if (width.value < 480) return SHORT_NECK;
  return beside() ? MIN_FRETS : width.value < 720 ? 12 : MIN_FRETS;
});
const neck = computed(() =>
  neckGeometry(width.value, height.value, 6, frets.value, store.leftHanded),
);
/** El texto va al lado del camino, y no encima. */
const beside = () => matchMedia('(width >= 960px), (max-height: 430px)').matches;
const row = computed(() => neck.value.boardHeight / 6);
/** Con el mástil al revés, los trastes graves son los que quedan lejos del texto. */
const notes = computed(() =>
  riff(neck.value.frets < MIN_FRETS ? 'spread' : store.leftHanded ? 'low' : 'high'),
);

/** El mástil elegido en Ajustes. Con «De colores», también las notas llevan el de su cuerda. */
const finish = computed(() => finishOf(store.neckStyle));
const colored = computed(() => store.neckStyle === 'strings');
const colors = computed(() => finishVariables(finish.value, themeOf(store.theme).speed));
const looks = computed(() =>
  TUNING.map((_, i) => {
    const string = i + 1;
    const wound = finish.value !== null && string >= finish.value.woundFrom;
    const plain = wound ? 'var(--neck-wound)' : 'var(--neck-plain, var(--text-dim))';
    return {
      width: 1 + string * (finish.value ? 0.35 : 0.25),
      line: colored.value ? stringColor(string).fill : plain,
      winding: wound ? 'rgb(0 0 0 / 35%)' : 'none',
      note: colored.value ? stringColor(string).fill : 'var(--speed)',
      text: colored.value ? stringColor(string).text : 'var(--on-speed)',
    };
  }),
);

let strings: VibratingString[] = [];
let opening: gsap.core.Timeline | null = null;

function showNote(string: number, fret: number) {
  const mark = marks.value?.[string - 1];
  const label = mark?.querySelector('text');
  if (!mark || !label) return;
  label.textContent = pitchName((TUNING[string - 1] ?? 0) + fret, store.latinNames);
  const x = neck.value.fretX(fret);
  const y = neck.value.stringY(string);
  gsap.killTweensOf(mark);
  gsap.set(mark, { x, y, opacity: 1 });
  if (!reducedMotion()) {
    const { radius } = neck.value;
    gsap.fromTo(
      mark.querySelector('.ring'),
      { attr: { r: radius }, opacity: 0.9 },
      { attr: { r: radius * 2.6 }, opacity: 0, duration: 0.6, ease: 'power2.out', overwrite: true },
    );
  }
  gsap.to(mark, { opacity: 0, duration: 0.35, delay: 0.35 });
}

const period = (string: number) => 0.045 + string * 0.006;

/** La nota llega: vibra la cuerda, se marca el traste y late la luz del fondo. */
function hit(string: number, fret: number) {
  if (store.neckMotion)
    strings[string - 1]?.release(neck.value.fretX(fret), row.value * 0.32, period(string));
  showNote(string, fret);
  emit('hit', string);
  if (reducedMotion() || !glow.value) return;
  gsap.fromTo(
    glow.value,
    { opacity: 0.24 },
    { opacity: 0.14, duration: 0.7, ease: 'power2.out', overwrite: true },
  );
}

/** Se tienden las cuerdas y caen los trastes desde la cejuela. */
function open() {
  const svg = root.value?.querySelector('svg');
  if (!svg || reducedMotion()) return;
  const middle = `50% ${neck.value.boardHeight / 2}px`;
  for (const string of strings) string.reach = 0;
  const redraw = () => {
    for (const string of strings) string.draw();
  };
  redraw();
  const all = (selector: string) => svg.querySelectorAll(selector);
  opening = gsap
    .timeline()
    .from(all('.wood'), { opacity: 0, duration: 0.4 }, 0)
    .from(
      all('.nut'),
      { scaleY: 0, transformOrigin: middle, duration: 0.45, ease: 'power3.out' },
      0,
    )
    .to(
      strings,
      { reach: 1, duration: 0.8, ease: 'power3.inOut', stagger: 0.05, onUpdate: redraw },
      0.1,
    )
    .from(
      all('.fret'),
      {
        scaleY: 0,
        transformOrigin: '50% 0%',
        duration: 0.5,
        ease: 'back.out(1.4)',
        stagger: 0.022,
      },
      0.2,
    )
    .from(
      all('.inlay'),
      {
        scale: 0,
        transformOrigin: '50% 50%',
        duration: 0.4,
        ease: 'back.out(3)',
        stagger: 0.04,
      },
      0.55,
    )
    .from(all('.number'), { opacity: 0, duration: 0.3, stagger: 0.04 }, 0.6);
}

/** `flow` sigue a la velocidad elegida con suavidad: se ve frenar y acelerar. */
const clock = { beat: -2.5, flow: 0 };
let stage: Stage | null = null;

function paint() {
  const context = canvas.value?.getContext('2d');
  if (context && stage) drawHighway(context, stage, notes.value, clock.beat);
}

/** El lienzo cubre desde el borde de arriba de la página hasta el pie del mástil. */
function measure() {
  const host = root.value;
  const element = canvas.value;
  const context = element?.getContext('2d');
  const still = wires.value?.getContext('2d');
  const page = host?.offsetParent;
  if (!host || !element || !context || !still || !page || !width.value) return;
  const text = host.previousElementSibling as HTMLElement | null;
  const ratio = Math.min(2, devicePixelRatio);
  const styles = getComputedStyle(host);
  const color = (name: string) => styles.getPropertyValue(name).trim();
  const scene: Scene = {
    width: page.clientWidth,
    height: host.offsetTop + host.offsetHeight,
    left: host.offsetLeft,
    top: host.offsetTop,
    neck: neck.value,
    colors: TUNING.map((_, i) => color(colored.value ? `--string-${i + 1}` : '--speed')),
    lane: color('--surface-hover'),
    inks: TUNING.map((_, i) => color(colored.value ? `--on-string-${i + 1}` : '--on-speed')),
    font: styles.fontFamily,
    narrow: !beside(),
    horizon: text ? text.offsetTop + text.offsetHeight : 0,
  };
  // Sobre el fondo del camino no hay nada que dibujar: mientras más chico el lienzo, más fluido.
  const skipped = Math.max(0, Math.floor(vanishingPoint(scene).y));
  const cover = {
    left: `${-scene.left}px`,
    top: `${-scene.top}px`,
    width: `${scene.width}px`,
    height: `${scene.height}px`,
  };
  for (const layer of [context, still]) {
    layer.canvas.width = scene.width * ratio;
    layer.canvas.height = (scene.height - skipped) * ratio;
    Object.assign(layer.canvas.style, {
      ...cover,
      top: `${skipped - scene.top}px`,
      height: `${scene.height - skipped}px`,
    });
    layer.setTransform(ratio, 0, 0, ratio, 0, -skipped * ratio);
  }
  // La luz llega hasta el pie de la página, bajo los controles. Un píxel menos, por el redondeo.
  const below = (host.nextElementSibling as HTMLElement | null)?.offsetHeight ?? 0;
  if (sky.value)
    Object.assign(sky.value.style, { ...cover, height: `${scene.height + below - 1}px` });
  stage = prepareStage(context, still, scene);
  if (glow.value) {
    const end = vanishingPoint(scene);
    Object.assign(glow.value.style, {
      left: `${end.x}px`,
      top: `${(end.y + scene.top) * (scene.narrow ? 0.5 : 0.45)}px`,
      width: `${scene.width * (scene.narrow ? 1.6 : 1)}px`,
    });
  }
  paint();
}

function advance(_time: number, delta: number) {
  if (!stage || clock.flow < 0.001) return;
  const before = clock.beat;
  clock.beat += (Math.min(delta, 100) / 60_000) * RIFF_TEMPO * clock.flow;
  if (!store.loading && !props.dragging)
    for (const note of notesBetween(notes.value, before, clock.beat)) hit(note.string, note.fret);
  paint();
}

/** Mientras se abre una canción el camino acelera: dice que algo está pasando. */
function wantedFlow() {
  if (props.dragging) return 0;
  if (store.loading) return reducedMotion() ? 0 : 5;
  return props.playing ? props.speed : 0;
}
watch(
  wantedFlow,
  (flow) => {
    gsap.to(clock, { flow, duration: 0.7, ease: 'power2.inOut', overwrite: true });
  },
  { immediate: true },
);

watch(
  neck,
  async () => {
    if (!width.value || !height.value) return;
    await nextTick();
    measure();
    if (strings.length || !lines.value?.length) {
      for (const string of strings) string.draw();
      return;
    }
    strings = lines.value.map(
      (line, i) =>
        new VibratingString([...line.querySelectorAll('path')], () => ({
          from: neck.value.x(0) + (store.leftHanded ? GUTTER : -GUTTER),
          to: neck.value.x(1),
          y: neck.value.stringY(i + 1),
        })),
    );
    open();
  },
  { flush: 'post' },
);

let previousY: number | null = null;
function letGo(string: VibratingString, index: number, fret: number) {
  string.release(string.at, string.offset, period(index + 1));
  showNote(index + 1, fret);
}

/** El puntero engancha la cuerda que cruza, la estira y la suelta al alejarse. */
function onPointermove(event: PointerEvent) {
  const box = root.value?.getBoundingClientRect();
  if (!box || props.dragging || store.loading) return;
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  const before = previousY ?? y;
  previousY = y;
  const { fret } = neck.value.at(x, y);
  const grip = row.value * 0.36;
  strings.forEach((string, i) => {
    const rest = neck.value.stringY(i + 1);
    const pull = y - rest;
    const crossed = before !== y && pull * (before - rest) <= 0;
    if (!string.held && !crossed) return;
    if (reducedMotion()) {
      showNote(i + 1, fret);
      return;
    }
    string.hold(x, Math.max(-grip, Math.min(grip, pull)));
    if (Math.abs(pull) >= grip) letGo(string, i, fret);
  });
}

function onPointerleave(event: PointerEvent) {
  previousY = null;
  const box = root.value?.getBoundingClientRect();
  const fret = box ? neck.value.at(event.clientX - box.left, 0).fret : 0;
  strings.forEach((string, i) => {
    if (string.held) letGo(string, i, fret);
  });
}

/** Un toque, sin arrastrar, también hace sonar la cuerda más cercana. */
function onPointerdown(event: PointerEvent) {
  const box = root.value?.getBoundingClientRect();
  if (!box || store.loading) return;
  const x = event.clientX - box.left;
  const { string, fret } = neck.value.at(x, event.clientY - box.top);
  strings[string - 1]?.release(x, row.value * 0.34, period(string));
  showNote(string, fret);
}

// El lienzo no se entera de que cambian las variables CSS.
watch(
  () => [store.theme, store.neckStyle],
  () => {
    measure();
    paint();
  },
);

// Con un archivo encima, las cuerdas se abren para recibirlo.
watch(
  () => props.dragging,
  (dragging) => {
    opening?.progress(1);
    strings.forEach((string, i) => {
      const middle = neck.value.x(0.5);
      const spread = row.value * 0.3 * (i < 3 ? -(i + 1) : 6 - i);
      if (dragging) string.bend(middle, spread);
      else string.release(middle, spread, period(i + 1));
    });
  },
);

// El mástil también se corre cuando cambia lo de arriba: al llegar las canciones recientes.
const layout = new ResizeObserver(measure);
onMounted(() => {
  const page = root.value?.offsetParent;
  if (page) layout.observe(page);
  if (root.value?.previousElementSibling) layout.observe(root.value.previousElementSibling);
  gsap.ticker.add(advance);
  // Los números del camino se dibujan una vez: que sea con la letra definitiva.
  document.fonts.ready.then(measure);
});
onBeforeUnmount(() => {
  layout.disconnect();
  opening?.kill();
  gsap.ticker.remove(advance);
  gsap.killTweensOf([clock, glow.value, ...(marks.value ?? [])]);
  for (const string of strings) string.dispose();
});
</script>

<template>
  <div
    ref="root"
    class="home-neck"
    data-home-neck
    aria-hidden="true"
    @pointermove="onPointermove"
    @pointerdown="onPointerdown"
    @pointerleave="onPointerleave"
  >
    <div ref="sky" class="sky"><div ref="glow" class="glow" /></div>
    <svg v-if="width && height" class="drawing" :viewBox="`0 0 ${width} ${height}`" :style="colors">
      <NeckBoard :neck="neck" :finish="finish" />
      <g v-for="(look, i) in looks" :key="i" ref="lines" class="string" :stroke-width="look.width">
        <path :stroke="look.line" />
        <path class="winding" :stroke="look.winding" />
      </g>
      <g v-for="(look, i) in looks" :key="i" ref="marks" class="note" :style="{ color: look.note }">
        <circle class="ring" :r="neck.radius" />
        <circle class="dot" :r="neck.radius" />
        <text class="label" :style="{ fill: look.text }" />
      </g>
      <text class="drop" :class="{ shown: dragging }" :x="neck.x(0.5)" :y="neck.boardHeight / 2">Suelta el archivo</text>
    </svg>
    <canvas ref="wires" class="highway" />
    <canvas ref="canvas" class="highway" />
  </div>
</template>

<style scoped>
.home-neck {
  position: relative;
  touch-action: pan-y;
}

.drawing {
  position: relative;
  display: block;
  overflow: visible;
  width: 100%;
  height: 100%;
}

.highway,
.sky,
.glow {
  position: absolute;
  pointer-events: none;
}

.sky {
  overflow: hidden;
}

/* La luz del fondo del camino. Late con cada nota. */
.glow {
  aspect-ratio: 1.4;
  background: radial-gradient(closest-side, var(--string-2), transparent);
  opacity: 0.14;
  will-change: opacity;
  translate: -50% -50%;
}

.string {
  fill: none;
}

.winding {
  stroke-dasharray: 1 2;
}

.note {
  opacity: 0;
}

.dot {
  fill: currentColor;
  stroke: var(--neck-ring, none);
  stroke-width: 2;
}

.ring {
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
}

.label {
  font-size: var(--small);
  font-weight: 700;
  text-anchor: middle;
  dominant-baseline: central;
}

.drop {
  fill: var(--neck-text, var(--text));
  stroke: var(--neck-wood, var(--well));
  stroke-width: 12;
  paint-order: stroke;
  font-size: var(--large);
  font-weight: 700;
  text-anchor: middle;
  dominant-baseline: central;
  opacity: 0;
  transition: opacity 0.15s;
}

.drop.shown {
  opacity: 1;
}
</style>
