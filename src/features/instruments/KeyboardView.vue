<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';
import { fitRange, HIGHEST_KEY, keyboardLayout, LOWEST_KEY } from '../../domain/keyboard';
import { pitchName, pitchNameWithOctave } from '../../domain/pitch';
import type { ActiveNote, TrackView } from '../../domain/types';
import { useSize } from '../../ui/useSize';
import { useInstrumentView } from './useInstrumentView';

const props = defineProps<{ track: TrackView }>();
const { store } = useSession();
const root = useTemplateRef<HTMLDivElement>('root');
const { width, height } = useSize(root);
const view = useInstrumentView();

const keys = computed(() => {
  const { range } = props.track;
  const { low, high } =
    store.fitKeyboard && range
      ? fitRange(range.low, range.high)
      : { low: LOWEST_KEY, high: HIGHEST_KEY };
  const layout = keyboardLayout(low, high);
  const unit = width.value / layout.whites;
  return (
    layout.keys
      .map((key) => ({
        midi: key.midi,
        black: key.black,
        x: key.x * unit,
        width: key.width * unit,
        height: key.black ? height.value * 0.62 : height.value,
      }))
      // Las negras van encima.
      .sort((a, b) => Number(a.black) - Number(b.black))
  );
});

const pitches = (notes: ActiveNote[]) => new Set(notes.filter((n) => !n.isDead).map((n) => n.midi));
const current = computed(() => pitches(view.value.current));
const context = computed(() => {
  if (store.noteScope === 'beat') return new Set<number>();
  return pitches(store.noteScope === 'bar' ? view.value.bar : view.value.next);
});

type Key = (typeof keys.value)[number];
const state = (key: Key) =>
  current.value.has(key.midi) ? 'current' : context.value.has(key.midi) ? store.noteScope : null;

function label(key: Key): string {
  const name = pitchName(key.midi, store.latinNames);
  if (current.value.has(key.midi) && store.noteNames !== 'none') return name;
  if (key.black) return '';
  if (store.noteNames === 'all') return name;
  // Los Do ubican la octava aunque no se pidan nombres.
  return key.midi % 12 === 0 ? pitchNameWithOctave(key.midi, store.latinNames) : '';
}

const pointed = shallowRef<Key | null>(null);
const spoken = computed(
  () =>
    [...current.value].map((midi) => pitchNameWithOctave(midi, store.latinNames)).join(', ') ||
    'silencio',
);
</script>

<template>
  <div
    ref="root"
    class="keyboard"
    role="img"
    :aria-label="store.playing ? 'Teclado' : `Teclado: ${spoken}`"
    @pointerleave="pointed = null"
  >
    <svg v-if="width && height" class="drawing" :viewBox="`0 0 ${width} ${height}`" aria-hidden="true">
      <g v-for="key in keys" :key="key.midi" :class="[key.black ? 'black' : 'white', state(key)]" @pointerenter="pointed = key">
        <rect class="key" :x="key.x + 0.5" y="-4" :width="Math.max(1, key.width - 1)" :height="key.height + 4" rx="3" />
        <circle v-if="state(key) === 'bar' || state(key) === 'next'" class="mark" :cx="key.x + key.width / 2" :cy="key.height - (key.black ? 9 : 28)" r="4" />
        <text class="label" :x="key.x + key.width / 2" :y="key.height - (key.black ? 11 : 12)">{{ label(key) }}</text>
      </g>
      <g v-if="pointed" class="pointed">
        <rect :x="Math.min(width - 42, Math.max(2, pointed.x + pointed.width / 2 - 20))" y="4" width="40" height="22" rx="4" />
        <text class="label" :x="Math.min(width - 22, Math.max(22, pointed.x + pointed.width / 2))" y="15">{{ pitchNameWithOctave(pointed.midi, store.latinNames) }}</text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.keyboard {
  min-width: 45rem;
}

.drawing {
  display: block;
  width: 100%;
  height: 100%;
}

.white .key {
  fill: var(--key-white);
  stroke: var(--key-line);
}

.black .key {
  fill: var(--key-black);
}

.current .key {
  fill: var(--speed);
}

.black.current .key {
  stroke: var(--key-black);
}

.label {
  fill: var(--key-black);
  font-size: 0.75rem;
  text-anchor: middle;
  dominant-baseline: central;
  pointer-events: none;
}

.current .label {
  fill: var(--on-speed);
  font-weight: 700;
}

.mark {
  fill: var(--line);
  pointer-events: none;
}

.white .mark {
  fill: var(--key-black);
  opacity: 0.6;
}

.next .mark {
  opacity: 1;
  fill: var(--speed);
  stroke: var(--key-black);
}

.pointed {
  pointer-events: none;
}

.pointed rect {
  fill: var(--ground);
  stroke: var(--line);
}

.pointed .label {
  fill: var(--text);
  font-size: var(--small);
}
</style>
