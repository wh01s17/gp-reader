<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';
import { pitchName, pitchNameWithOctave } from '../../domain/pitch';
import type { ActiveNote, TrackView } from '../../domain/types';
import { useSize } from '../../ui/useSize';
import NeckBoard from './NeckBoard.vue';
import { neckGeometry } from './neckGeometry';
import { useInstrumentView } from './useInstrumentView';

const props = defineProps<{ track: TrackView }>();
const { store } = useSession();
const root = useTemplateRef<HTMLDivElement>('root');
const { width, height } = useSize(root);
const view = useInstrumentView();

const neck = computed(() =>
  neckGeometry(
    width.value,
    height.value,
    props.track.tuning.length,
    props.track.fretCount,
    store.leftHanded,
  ),
);

/** Entre cuerdas muy juntas los nombres se montan unos sobre otros. */
const legible = computed(() => neck.value.radius >= 7.5);
const named = computed(() => legible.value && store.noteNames !== 'none');

type Dot = { key: string; x: number; y: number; name: string; dead: boolean };
function dotsOf(notes: ActiveNote[]): Dot[] {
  const dots: Dot[] = [];
  for (const { string, fret, midi, isDead } of notes) {
    if (string === null || fret === null) continue;
    dots.push({
      key: `${string}/${fret}`,
      // Con cejilla, la cuerda "al aire" suena en el traste de la cejilla.
      x: neck.value.fretX(fret),
      y: neck.value.stringY(string),
      name: pitchName(midi, store.latinNames),
      dead: isDead,
    });
  }
  return dots;
}

const current = computed(() => dotsOf(view.value.current));
const context = computed(() => {
  if (store.noteScope === 'beat') return [];
  const sounding = new Set(current.value.map((dot) => dot.key));
  const notes = store.noteScope === 'bar' ? view.value.bar : view.value.next;
  return dotsOf(notes).filter((dot) => !sounding.has(dot.key));
});

/** Todas las posiciones del mástil con su nota. */
const names = computed(() => {
  if (store.noteNames !== 'all' || !legible.value) return [];
  return props.track.tuning.flatMap((open, i) =>
    Array.from({ length: props.track.fretCount + 1 }, (_, fret) => ({
      key: `${i}/${fret}`,
      x: neck.value.fretX(fret),
      y: neck.value.stringY(i + 1),
      name: pitchName(open + fret, store.latinNames),
    })),
  );
});

const pointed = shallowRef<{ x: number; y: number; name: string } | null>(null);
function onPointermove(event: PointerEvent) {
  const box = root.value?.getBoundingClientRect();
  if (!box) return;
  const { string, fret } = neck.value.at(event.clientX - box.left, event.clientY - box.top);
  const open = props.track.tuning[string - 1] ?? 0;
  pointed.value = {
    x: neck.value.fretX(fret),
    y: neck.value.stringY(string),
    name: pitchNameWithOctave(open + fret, store.latinNames),
  };
}

const spoken = computed(
  () =>
    view.value.current.map((n) => `cuerda ${n.string}, traste ${n.fret}`).join('; ') || 'silencio',
);
</script>

<template>
  <div
    ref="root"
    class="neck"
    data-practice-neck
    role="img"
    :aria-label="store.playing ? 'Mástil' : `Mástil: ${spoken}`"
    @pointermove="onPointermove"
    @pointerleave="pointed = null"
  >
    <svg v-if="width && height" class="drawing" :viewBox="`0 0 ${width} ${height}`" aria-hidden="true">
      <NeckBoard :neck="neck" :capo="track.capo" />
      <text v-for="n in names" :key="n.key" class="name" :x="n.x" :y="n.y">{{ n.name }}</text>
      <g v-for="dot in context" :key="`c${dot.key}`" :class="store.noteScope">
        <circle :cx="dot.x" :cy="dot.y" :r="neck.radius" />
        <text v-if="named" class="label" :x="dot.x" :y="dot.y">{{ dot.name }}</text>
      </g>
      <g v-for="dot in current" :key="dot.key" class="current" data-testid="neck-note">
        <circle :cx="dot.x" :cy="dot.y" :r="neck.radius" />
        <text v-if="dot.dead" class="label" :x="dot.x" :y="dot.y">X</text>
        <text v-else-if="named" class="label" :x="dot.x" :y="dot.y">{{ dot.name }}</text>
      </g>
      <g v-if="pointed" class="pointed">
        <rect :x="pointed.x - 19" :y="pointed.y - 11" width="38" height="22" rx="4" />
        <text class="label" :x="pointed.x" :y="pointed.y">{{ pointed.name }}</text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.neck {
  min-width: 45rem;
}

.drawing {
  display: block;
  width: 100%;
  height: 100%;
}

.label,
.name {
  font-size: var(--small);
  text-anchor: middle;
  dominant-baseline: central;
}

.name {
  fill: var(--text-dim);
  /* Halo del color del mástil, para que la cuerda no tache el nombre. */
  stroke: var(--ink);
  stroke-width: 6;
  paint-order: stroke;
}

.current circle {
  fill: var(--speed);
}

.current .label {
  fill: var(--ink);
  font-weight: 700;
}

.bar circle {
  fill: var(--surface-hover);
  stroke: var(--line);
}

.next circle {
  fill: var(--ink);
  stroke: var(--speed);
  stroke-width: 2;
}

.bar .label,
.next .label,
.pointed .label {
  fill: var(--text);
}

.pointed rect {
  fill: var(--ground);
  stroke: var(--line);
}
</style>
