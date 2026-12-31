<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';
import { finishOf, finishVariables } from '../../domain/neckFinish';
import { degreeOf, inScale } from '../../domain/scales';
import { themeOf } from '../../domain/themes';
import type { ActiveNote, TrackView } from '../../domain/types';
import { useSize } from '../../ui/useSize';
import NeckBoard from './NeckBoard.vue';
import NeckStrings from './NeckStrings.vue';
import { neckGeometry } from './neckGeometry';
import { stringColor } from './stringColor';
import { useFollow } from './useFollow';
import { useInstrumentView } from './useInstrumentView';
import { useNoteLabel } from './useNoteLabel';

const props = defineProps<{ track: TrackView }>();
const session = useSession();
const { store } = session;
const root = useTemplateRef<HTMLDivElement>('root');
const { width, height } = useSize(root);
const view = useInstrumentView();
const label = useNoteLabel();

const neck = computed(() =>
  neckGeometry(
    width.value,
    height.value,
    props.track.tuning.length,
    props.track.fretCount,
    store.leftHanded,
  ),
);

/** Con cuerdas de colores, cada nota lleva el de la suya. */
const colored = computed(() => store.neckStyle === 'strings');
const strings = useTemplateRef<InstanceType<typeof NeckStrings>>('strings');
const finish = computed(() => finishOf(store.neckStyle));
const colors = computed(() => finishVariables(finish.value, themeOf(store.theme).speed));

/** Entre cuerdas muy juntas los nombres se montan unos sobre otros. */
const legible = computed(() => neck.value.radius >= 6.5);
const named = computed(() => legible.value && store.noteNames !== 'none');

const fit = (name: string) => ({
  fontSize: `min(var(--small), ${neck.value.labelSize(name)}px)`,
});

type Dot = { key: string; string: number; x: number; y: number; name: string; dead: boolean };
function dotsOf(notes: ActiveNote[]): Dot[] {
  const dots: Dot[] = [];
  for (const { string, fret, midi, isDead } of notes) {
    if (string === null || fret === null) continue;
    dots.push({
      key: `${string}/${fret}`,
      string,
      // Con cejilla, la cuerda "al aire" suena en el traste de la cejilla.
      x: neck.value.fretX(fret),
      y: neck.value.stringY(string),
      name: label.short(midi),
      dead: isDead,
    });
  }
  return dots;
}

const current = computed(() => dotsOf(view.value.current));
useFollow(root, () => current.value[0]?.x);
const context = computed(() => {
  if (store.noteScope === 'beat') return [];
  const sounding = new Set(current.value.map((dot) => dot.key));
  const notes = store.noteScope === 'bar' ? view.value.bar : view.value.next;
  return dotsOf(notes).filter((dot) => !sounding.has(dot.key));
});

/** Todas las posiciones del mástil con su nota. */
const names = computed(() => {
  // Con una escala se nombran solo sus notas: eso es lo que se quiere ver.
  if (store.noteNames !== 'all' || !legible.value || store.scale) return [];
  return props.track.tuning.flatMap((open, i) =>
    Array.from({ length: props.track.fretCount + 1 }, (_, fret) => ({
      key: `${i}/${fret}`,
      open: fret === 0,
      x: neck.value.fretX(fret),
      y: neck.value.stringY(i + 1),
      name: label.short(open + fret),
    })),
  );
});

const degrees = computed(() => {
  const { scale } = store;
  if (!scale) return [];
  return props.track.tuning.flatMap((open, i) =>
    Array.from({ length: props.track.fretCount + 1 }, (_, fret) => ({ fret, midi: open + fret }))
      // Detrás de la cejilla no suena nada; la cuerda al aire es la cejilla misma.
      .filter(({ fret, midi }) => fret >= props.track.capo && inScale(midi, scale))
      .map(({ fret, midi }) => ({
        key: `${i}/${fret}`,
        x: neck.value.fretX(fret),
        y: neck.value.stringY(i + 1),
        name: label.short(midi),
        root: degreeOf(midi, scale.root) === 0,
      })),
  );
});

const pointed = shallowRef<{ x: number; y: number; name: string } | null>(null);
let over = 0;
function onPointerleave() {
  over = 0;
  pointed.value = null;
}
function onPointermove(event: PointerEvent) {
  const box = root.value?.getBoundingClientRect();
  if (!box) return;
  const { string, fret } = neck.value.at(event.clientX - box.left, event.clientY - box.top);
  // Al pasar de una cuerda a otra, el puntero la hace sonar a la vista.
  if (over && string !== over) strings.value?.pluck(string, event.clientX - box.left);
  over = string;
  const open = props.track.tuning[string - 1] ?? 0;
  pointed.value = {
    x: neck.value.fretX(fret),
    y: neck.value.stringY(string),
    name: label.long(open + fret),
  };
}

/** Editando, un clic escribe la nota o la quita. Detrás de la cejilla, la cuerda al aire. */
function onClick(event: MouseEvent) {
  const box = root.value?.getBoundingClientRect();
  if (!box || !store.editing) return;
  const { string, fret } = neck.value.at(event.clientX - box.left, event.clientY - box.top);
  session.edit((editor) => editor.writeFret(string, Math.max(0, fret - props.track.capo)));
}

/** El rótulo de la nota señalada, sin salirse del mástil. */
const tip = computed(() => {
  const { x, name } = pointed.value ?? { x: 0, name: '' };
  const wide = Math.max(38, name.length * 7 + 12);
  return { width: wide, x: Math.min(width.value - wide / 2, Math.max(wide / 2, x)) };
});

const spoken = computed(
  () =>
    view.value.current.map((n) => `cuerda ${n.string}, traste ${n.fret}`).join('; ') || 'silencio',
);
</script>

<template>
  <div
    ref="root"
    class="neck"
    :class="{ writable: store.editing }"
    data-practice-neck
    role="img"
    :aria-label="store.playing ? 'Mástil' : `Mástil: ${spoken}`"
    @pointermove="onPointermove"
    @click="onClick"
    @pointerleave="onPointerleave"
  >
    <svg v-if="width && height" class="drawing" :viewBox="`0 0 ${width} ${height}`" aria-hidden="true" :style="colors">
      <NeckBoard :neck="neck" :finish="finish" />
      <NeckStrings ref="strings" :neck="neck" :finish="finish" :colored="colored" :animated="store.neckMotion" :struck="view.struck" />
      <rect v-if="track.capo" class="capo" :x="neck.fretX(track.capo) - 5" y="0" width="10" :height="neck.boardHeight" rx="4" />
      <text v-for="n in names" :key="n.key" class="name" :class="{ open: n.open }" :x="n.x" :y="n.y">{{ n.name }}</text>
      <g v-for="dot in degrees" :key="`d${dot.key}`" class="degree" :class="{ root: dot.root }" data-testid="scale-note">
        <circle :cx="dot.x" :cy="dot.y" :r="neck.radius * 0.8" />
        <text v-if="named" class="label" :x="dot.x" :y="dot.y" :style="fit(dot.name)">{{ dot.name }}</text>
      </g>
      <g v-for="dot in context" :key="`c${dot.key}`" :class="store.noteScope">
        <circle :cx="dot.x" :cy="dot.y" :r="neck.radius" />
        <text v-if="named" class="label" :x="dot.x" :y="dot.y" :style="fit(dot.name)">{{ dot.name }}</text>
      </g>
      <g v-for="dot in current" :key="dot.key" class="current" data-testid="neck-note" :style="colored && { '--dot': stringColor(dot.string).fill, '--on-dot': stringColor(dot.string).text }">
        <circle :cx="dot.x" :cy="dot.y" :r="neck.radius" />
        <text v-if="dot.dead" class="label" :x="dot.x" :y="dot.y">X</text>
        <text v-else-if="named" class="label" :x="dot.x" :y="dot.y" :style="fit(dot.name)">{{ dot.name }}</text>
      </g>
      <g v-if="pointed" class="pointed">
        <rect :x="tip.x - tip.width / 2" :y="pointed.y - 11" :width="tip.width" height="22" rx="4" />
        <text class="label" :x="tip.x" :y="pointed.y">{{ pointed.name }}</text>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.neck {
  /* En píxeles es lo legible: al agrandar la interfaz no necesita más. */
  min-width: min(45rem, 765px);
}

.writable {
  cursor: pointer;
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
  fill: var(--neck-text, var(--text-dim));
  /* Halo del color del mástil, para que la cuerda no tache el nombre. */
  stroke: var(--neck-wood, var(--well));
  stroke-width: 6;
  paint-order: stroke;
}

/* La cuerda al aire queda fuera de la madera. */
.name.open {
  fill: var(--text-dim);
  stroke: var(--ground);
}

/* Más chicas y del color del mástil: la que suena, llena y de otro color, sigue mandando. */
.degree circle {
  fill: var(--neck-wood, var(--well));
  stroke: var(--neck-text, var(--text-dim));
  stroke-width: 1.5;
}

.degree .label {
  fill: var(--neck-text, var(--text));
}

.degree.root circle {
  fill: var(--neck-text, var(--text));
}

.degree.root .label {
  fill: var(--neck-wood, var(--ground));
  font-weight: 700;
}

.capo {
  fill: var(--text-dim);
  stroke: var(--well);
}

.current circle {
  fill: var(--dot, var(--speed));
  stroke: var(--neck-ring, none);
  stroke-width: 2;
}

.current .label {
  fill: var(--on-dot, var(--on-speed));
  font-weight: 700;
}

.bar circle {
  fill: var(--surface-hover);
  stroke: var(--line);
}

.next circle {
  fill: var(--well);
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
