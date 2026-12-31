<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue';
import {
  CURVE_END,
  CURVE_STEP,
  CURVE_TOP,
  type CurvePoint,
  movePoint,
  sameCurve,
  TONE,
  toneName,
} from '../../domain/bend';

/** La curva de un bend: el tiempo va de izquierda a derecha y la altura, hacia arriba. */
const props = defineProps<{ points: CurvePoint[] | null }>();
const emit = defineEmits<{ change: [points: CurvePoint[]] }>();

const WIDTH = 320;
const HEIGHT = 124;
const EDGE = { left: 24, right: 10, top: 10, bottom: 10 };
const x = (at: number) => EDGE.left + (at / CURVE_END) * (WIDTH - EDGE.left - EDGE.right);
const y = (value: number) =>
  HEIGHT - EDGE.bottom - (value / CURVE_TOP) * (HEIGHT - EDGE.top - EDGE.bottom);
const TONES = [0, 1, 2, 3];

const drawing = useTemplateRef<SVGSVGElement>('drawing');
/** Mientras se arrastra se ve aquí; al soltar es un solo cambio. */
const draft = shallowRef<CurvePoint[] | null>(null);
const held = shallowRef(-1);
const curve = computed(() => draft.value ?? props.points);
/** Antes del primer punto y después del último, la altura se mantiene. */
const line = computed(() => {
  const points = curve.value;
  const first = points?.[0];
  const last = points?.at(-1);
  if (!points || !first || !last) return `M${x(0)} ${y(0)}H${x(CURVE_END)}`;
  const middle = points.map(({ at, value }) => `L${x(at)} ${y(value)}`).join('');
  return `M${x(0)} ${y(first.value)}${middle}H${x(CURVE_END)}`;
});

function placeOf(event: PointerEvent) {
  const box = drawing.value?.getBoundingClientRect();
  if (!box) return null;
  const left = ((event.clientX - box.left) / box.width) * WIDTH;
  const top = ((event.clientY - box.top) / box.height) * HEIGHT;
  return {
    at: ((left - EDGE.left) / (WIDTH - EDGE.left - EDGE.right)) * CURVE_END,
    value: ((HEIGHT - EDGE.bottom - top) / (HEIGHT - EDGE.top - EDGE.bottom)) * CURVE_TOP,
  };
}

function onDown(event: PointerEvent, index: number) {
  if (!props.points || event.button) return;
  held.value = index;
  draft.value = props.points;
  (event.currentTarget as SVGElement).setPointerCapture(event.pointerId);
}
function onMove(event: PointerEvent) {
  const place = placeOf(event);
  if (held.value < 0 || !props.points || !place) return;
  draft.value = movePoint(props.points, held.value, place.at, place.value);
}
function onUp() {
  if (draft.value && props.points && !sameCurve(draft.value, props.points))
    emit('change', draft.value);
  onCancel();
}
function onCancel() {
  held.value = -1;
  draft.value = null;
}

const ARROWS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-CURVE_STEP, 0],
  ArrowRight: [CURVE_STEP, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};
/** Con un punto enfocado, las flechas son suyas y no del cursor de la hoja. */
function onKey(event: KeyboardEvent, index: number) {
  const step = ARROWS[event.key];
  const point = props.points?.[index];
  if (!step || !point || !props.points || event.ctrlKey || event.altKey) return;
  // Al cerrar el panel el foco tarda un instante en salir de aquí.
  if (!drawing.value?.checkVisibility()) return;
  event.preventDefault();
  event.stopPropagation();
  emit('change', movePoint(props.points, index, point.at + step[0], point.value + step[1]));
}
</script>

<template>
  <svg ref="drawing" class="curve" :class="{ off: !points }" :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" role="group" aria-label="Curva del bend">
    <g v-for="tone in TONES" :key="tone" aria-hidden="true">
      <path class="grid" :d="`M${x(0)} ${y(tone * TONE)}H${x(CURVE_END)}`" />
      <text class="tone" :x="EDGE.left - 8" :y="y(tone * TONE)">{{ tone }}</text>
    </g>
    <path class="line" :d="line" />
    <g
      v-for="(point, i) in curve ?? []"
      :key="i"
      class="point"
      :class="{ held: held === i }"
      role="slider"
      tabindex="0"
      :aria-label="`Punto ${i + 1} de ${curve?.length}`"
      :aria-valuemin="0"
      :aria-valuemax="CURVE_TOP"
      :aria-valuenow="point.value"
      :aria-valuetext="`${toneName(point.value)}, al ${Math.round((point.at / CURVE_END) * 100)} % de la nota`"
      @pointerdown="onDown($event, i)"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onCancel"
      @keydown="onKey($event, i)"
    >
      <circle class="reach" :cx="x(point.at)" :cy="y(point.value)" r="15" />
      <circle class="dot" :cx="x(point.at)" :cy="y(point.value)" r="6" />
    </g>
  </svg>
</template>

<style scoped>
.curve {
  display: block;
  width: 100%;
  border-radius: 6px;
  background: var(--well);
  touch-action: none;
}

.grid {
  stroke: var(--surface-hover);
}

.tone {
  fill: var(--text-dim);
  font-size: 12px;
  text-anchor: end;
  dominant-baseline: central;
}

.line {
  fill: none;
  stroke: var(--text);
  stroke-width: 2.5;
  stroke-linejoin: round;
}

.off .line {
  stroke: var(--line);
}

.point {
  cursor: grab;
  outline: none;
}

.point.held {
  cursor: grabbing;
}

.reach {
  fill: transparent;
}

.dot {
  fill: var(--text);
}

.point:focus-visible .dot {
  stroke: var(--well);
  stroke-width: 2;
  outline: 2px solid var(--text);
  outline-offset: 2px;
  border-radius: 50%;
}

@media (hover: hover) {
  .point:hover .reach {
    fill: var(--text);
    fill-opacity: 0.15;
  }
}
</style>
