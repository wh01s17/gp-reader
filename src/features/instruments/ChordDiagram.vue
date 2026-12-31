<script setup lang="ts">
import { computed } from 'vue';
import type { ChordShape } from '../../domain/chords';

/** Digitación de un acorde: la cuerda más grave a la izquierda, o a la derecha para zurdos. */
const props = defineProps<{ shape: ChordShape; leftHanded: boolean }>();
const GAP = 13;
const TOP = 16;
const SIDE = 18;

const strings = computed(() => props.shape.frets.length);
const width = computed(() => SIDE * 2 + (strings.value - 1) * GAP);
const bottom = computed(() => TOP + props.shape.rows * GAP);
const x = (i: number) => SIDE + (props.leftHanded ? i : strings.value - 1 - i) * GAP;
const y = (fret: number) => TOP + (fret - props.shape.first + 0.5) * GAP;
const marks = computed(() => props.shape.frets.map((fret, i) => ({ fret, i })));
const pressed = computed(() => marks.value.filter(({ fret }) => fret));
</script>

<template>
  <svg class="diagram" :viewBox="`0 0 ${width} ${bottom + 3}`" aria-hidden="true">
    <path v-for="row in shape.rows + 1" :key="`r${row}`" class="line" :class="{ nut: row === 1 && shape.first === 1 }" :d="`M${SIDE} ${TOP + (row - 1) * GAP}H${width - SIDE}`" />
    <path v-for="{ i } in marks" :key="`s${i}`" class="line" :d="`M${x(i)} ${TOP}V${bottom}`" />
    <text v-if="shape.first > 1" class="first" :x="leftHanded ? width - SIDE + 8 : SIDE - 8" :y="y(shape.first)" :text-anchor="leftHanded ? 'start' : 'end'">{{ shape.first }}</text>
    <path v-if="shape.barre" class="barre" :d="`M${x(shape.barre.from)} ${y(shape.barre.fret)}H${x(shape.barre.to)}`" />
    <circle v-for="{ fret, i } in pressed" :key="`p${i}`" class="finger" :cx="x(i)" :cy="y(fret ?? 0)" r="4.5" />
    <template v-for="{ fret, i } in marks" :key="`m${i}`">
      <circle v-if="fret === 0" class="open" :cx="x(i)" :cy="TOP - 7" r="3" />
      <path v-else-if="fret === null" class="muted" :d="`M${x(i) - 3} ${TOP - 10}l6 6m0-6l-6 6`" />
    </template>
  </svg>
</template>

<style scoped>
.diagram {
  display: block;
  min-height: 0;
  max-width: 100%;
}

.line {
  stroke: var(--line);
}

.nut {
  stroke: var(--text);
  stroke-width: 3;
}

.finger {
  fill: var(--text);
}

.barre {
  stroke: var(--text);
  stroke-width: 9;
  stroke-linecap: round;
}

.open,
.muted {
  fill: none;
  stroke: var(--text-dim);
  stroke-width: 1.25;
}

.first {
  fill: var(--text-dim);
  font-size: 10px;
  dominant-baseline: central;
}
</style>
