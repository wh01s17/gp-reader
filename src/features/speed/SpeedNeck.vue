<script setup lang="ts">
import { computed } from 'vue';
import { MAX_SPEED, MIN_SPEED, SPEED_STEP } from '../../domain/speed';

const props = defineProps<{ speed: number; target: { from: number; to: number } | null }>();
const emit = defineEmits<{ change: [speed: number]; nudge: [direction: 1 | -1] }>();

const min = Math.round(MIN_SPEED * 100);
const max = Math.round(MAX_SPEED * 100);
const step = Math.round(SPEED_STEP * 100);
const percent = computed(() => Math.round(props.speed * 100));

const position = (value: number) => ((value - min) / (max - min)) * 100;
const frets = Array.from({ length: (max - min) / step + 1 }, (_, i) => min + i * step);
/** Como en una guitarra: un punto de referencia, y dos en la "octava", la velocidad original. */
const inlays = [50, 75, 125, 150, 175];
const labels = [25, 50, 75, 100, 125, 150, 175, 200];

const band = computed(() => {
  if (!props.target) return null;
  const from = position(props.target.from * 100);
  return { x: from, width: position(props.target.to * 100) - from };
});

function onInput(event: Event) {
  const input = event.target as HTMLInputElement;
  const snapped = Math.round(Number(input.value) / step) * step;
  input.value = String(snapped);
  emit('change', snapped / 100);
}

function onKeydown(event: KeyboardEvent) {
  const up = event.key === 'ArrowRight' || event.key === 'ArrowUp';
  const down = event.key === 'ArrowLeft' || event.key === 'ArrowDown';
  if (!up && !down) return;
  event.preventDefault();
  emit('nudge', up ? 1 : -1);
}
</script>

<template>
  <div class="neck">
    <svg class="board" aria-hidden="true">
      <rect class="wood" width="100%" height="28" rx="3" />
      <rect v-if="band" class="band" :x="`${band.x}%`" :width="`${band.width}%`" height="28" />
      <line
        v-for="fret in frets"
        :key="fret"
        :class="fret === 100 ? 'nut' : 'fret'"
        :x1="`${position(fret)}%`"
        :x2="`${position(fret)}%`"
        y1="0"
        y2="28"
      />
      <circle v-for="inlay in inlays" :key="inlay" class="inlay" :cx="`${position(inlay)}%`" cy="14" r="4" />
      <circle class="inlay" :cx="`${position(100)}%`" cy="8" r="4" />
      <circle class="inlay" :cx="`${position(100)}%`" cy="20" r="4" />
      <text v-for="label in labels" :key="label" class="label" :x="`${position(label)}%`" y="44">
        {{ label }}
      </text>
    </svg>
    <input
      class="slider"
      type="range"
      aria-label="Velocidad"
      :aria-valuetext="`${percent} %`"
      :min="min"
      :max="max"
      step="1"
      :value="percent"
      @input="onInput"
      @pointerup="($event.target as HTMLInputElement).blur()"
      @keydown="onKeydown"
    />
  </div>
</template>

<style scoped>
.neck {
  --thumb: 14px;
  position: relative;
  height: 48px;
  padding: 0 calc(var(--thumb) / 2);
}

.board {
  display: block;
  width: 100%;
  height: 48px;
  overflow: visible;
}

.wood {
  fill: var(--ink);
}

.band {
  fill: var(--speed);
  opacity: 0.35;
}

.fret {
  stroke: var(--line);
  stroke-width: 1;
}

.nut {
  stroke: var(--text);
  stroke-width: 3;
}

.inlay {
  fill: var(--text-dim);
}

.label {
  fill: var(--text-dim);
  font-size: var(--small);
  font-variant-numeric: tabular-nums;
  text-anchor: middle;
}

.slider {
  position: absolute;
  inset: 0 0 auto;
  width: 100%;
  height: 28px;
  margin: 0;
  background: none;
  appearance: none;
  cursor: grab;
}

.slider:active {
  cursor: grabbing;
}

.slider::-webkit-slider-runnable-track {
  height: 28px;
}

.slider::-webkit-slider-thumb {
  width: var(--thumb);
  height: 36px;
  margin-top: -4px;
  border: 2px solid var(--ink);
  border-radius: 5px;
  background: var(--speed);
  appearance: none;
}

.slider::-moz-range-thumb {
  width: var(--thumb);
  height: 36px;
  border: 2px solid var(--ink);
  border-radius: 5px;
  background: var(--speed);
  box-sizing: border-box;
}
</style>
