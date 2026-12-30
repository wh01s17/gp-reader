<script setup lang="ts">
import { computed } from 'vue';
import { fretMarkers, fretWire } from '../../domain/fretboard';
import type { NeckGeometry } from './neckGeometry';

// Lo que no cambia con la música. Va aparte para no redibujarlo con cada nota.
const props = defineProps<{
  neck: NeckGeometry;
  capo: number;
  /** Sin cuerdas: las dibuja quien lo usa. */
  bare?: boolean;
}>();
const markers = computed(() => fretMarkers(props.neck.frets));
const wires = computed(() =>
  Array.from({ length: props.neck.frets }, (_, i) =>
    props.neck.x(fretWire(i + 1, props.neck.frets)),
  ),
);
</script>

<template>
  <g>
    <rect class="wood" :x="Math.min(neck.x(0), neck.x(1))" y="0" :width="neck.length" :height="neck.boardHeight" />
    <template v-for="marker in markers" :key="marker.fret">
      <template v-if="marker.double">
        <circle class="inlay" :cx="neck.fretX(marker.fret)" :cy="neck.boardHeight * 0.3" r="4" />
        <circle class="inlay" :cx="neck.fretX(marker.fret)" :cy="neck.boardHeight * 0.7" r="4" />
      </template>
      <circle v-else class="inlay" :cx="neck.fretX(marker.fret)" :cy="neck.boardHeight / 2" r="4" />
      <text class="number" :x="neck.fretX(marker.fret)" :y="neck.boardHeight + 15">{{ marker.fret }}</text>
    </template>
    <line v-for="(x, i) in wires" :key="i" class="fret" :x1="x" :x2="x" y1="0" :y2="neck.boardHeight" />
    <line class="nut" :x1="neck.x(0)" :x2="neck.x(0)" y1="0" :y2="neck.boardHeight" />
    <line
      v-for="string in bare ? 0 : neck.strings"
      :key="string"
      class="string"
      :x1="0"
      :x2="neck.width"
      :y1="neck.stringY(string)"
      :y2="neck.stringY(string)"
      :stroke-width="0.8 + string * 0.25"
    />
    <rect
      v-if="capo"
      class="capo"
      :x="neck.fretX(capo) - 5"
      y="0"
      width="10"
      :height="neck.boardHeight"
      rx="4"
    />
  </g>
</template>

<style scoped>
.wood {
  fill: var(--ink);
}

.inlay {
  fill: var(--surface-hover);
}

.fret {
  stroke: var(--surface-hover);
  stroke-width: 2;
}

.nut {
  stroke: var(--text);
  stroke-width: 4;
}

.string {
  stroke: var(--line);
}

.capo {
  fill: var(--text-dim);
}

.number {
  fill: var(--text-dim);
  font-size: var(--small);
  text-anchor: middle;
}
</style>
