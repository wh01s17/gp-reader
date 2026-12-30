<script setup lang="ts">
import { computed } from 'vue';
import { fretMarkers, fretWire } from '../../domain/fretboard';
import type { NeckFinish } from '../../domain/neckFinish';
import type { NeckGeometry } from './neckGeometry';

// Lo que no cambia con la música. Va aparte para no redibujarlo con cada nota.
const props = defineProps<{
  neck: NeckGeometry;
  /** Sin él, los colores del tema. */
  finish: NeckFinish | null;
}>();
const wires = computed(() =>
  Array.from({ length: props.neck.frets }, (_, i) =>
    props.neck.x(fretWire(i + 1, props.neck.frets)),
  ),
);
const markers = computed(() => fretMarkers(props.neck.frets));

/** Contorno de una marca centrada en el traste. */
function inlayPath(fret: number): string {
  const { neck, finish } = props;
  const x = neck.fretX(fret);
  const space = Math.abs((wires.value[fret - 1] ?? 0) - (wires.value[fret - 2] ?? neck.x(0)));
  const middle = neck.boardHeight / 2;
  const half = Math.min(space * 0.3, 16);
  const tall = neck.boardHeight * 0.32;
  if (finish?.inlayShape === 'diamond')
    return `M${x} ${middle - 11}L${x + 7} ${middle}L${x} ${middle + 11}L${x - 7} ${middle}Z`;
  const slope = finish?.inlayShape === 'trapezoid' ? tall * 0.22 : 0;
  // El lado corto mira hacia el cuerpo.
  const [left, right] = neck.x(1) > neck.x(0) ? [0, slope] : [slope, 0];
  return `M${x - half} ${middle - tall + left}L${x + half} ${middle - tall + right}L${x + half} ${middle + tall - right}L${x - half} ${middle + tall - left}Z`;
}

/** Vetas a lo largo del diapasón: siempre las mismas, para que no bailen al cambiar el tamaño. */
const grain = computed(() => {
  if (!props.finish) return [];
  const { neck } = props;
  const start = Math.min(neck.x(0), neck.x(1));
  return Array.from({ length: 14 }, (_, i) => {
    const y = ((i + 0.3 + ((i * 7) % 5) * 0.12) / 14) * neck.boardHeight;
    const bend = (((i * 5) % 7) - 3) * 0.9;
    const third = neck.length / 3;
    return {
      path: `M${start} ${y}c${third} ${bend} ${third * 2} ${-bend} ${neck.length} ${bend / 2}`,
      width: 0.8 + ((i * 3) % 4) * 0.8,
    };
  });
});
</script>

<template>
  <g>
    <rect class="wood" :x="Math.min(neck.x(0), neck.x(1))" y="0" :width="neck.length" :height="neck.boardHeight" />
    <path v-for="(vein, i) in grain" :key="i" class="grain" :d="vein.path" :stroke="finish?.grain" :stroke-width="vein.width" />
    <path v-if="finish?.firstInlay" class="inlay" :d="inlayPath(1)" />
    <template v-for="marker in markers" :key="marker.fret">
      <template v-if="!finish || finish.inlayShape === 'dot' || (finish.inlayShape === 'diamond' && marker.double)">
        <template v-if="marker.double">
          <circle class="inlay" :cx="neck.fretX(marker.fret)" :cy="neck.boardHeight * 0.3" :r="finish ? 5 : 4" />
          <circle class="inlay" :cx="neck.fretX(marker.fret)" :cy="neck.boardHeight * 0.7" :r="finish ? 5 : 4" />
        </template>
        <circle v-else class="inlay" :cx="neck.fretX(marker.fret)" :cy="neck.boardHeight / 2" :r="finish ? 5 : 4" />
      </template>
      <path v-else-if="finish.inlayShape !== 'none'" class="inlay" :d="inlayPath(marker.fret)" />
      <text class="number" :x="neck.fretX(marker.fret)" :y="neck.boardHeight + 15">{{ marker.fret }}</text>
    </template>
    <line v-for="(x, i) in wires" :key="i" class="fret" :x1="x" :x2="x" y1="0" :y2="neck.boardHeight" />
    <line class="nut" :x1="neck.x(0)" :x2="neck.x(0)" y1="0" :y2="neck.boardHeight" />
  </g>
</template>

<style scoped>
.wood {
  fill: var(--neck-wood, var(--well));
}

.grain {
  fill: none;
  opacity: 0.55;
}

.inlay {
  fill: var(--neck-inlay, var(--surface-hover));
}

.fret {
  stroke: var(--neck-fret, var(--surface-hover));
  stroke-width: 2;
}

.nut {
  stroke: var(--neck-nut, var(--text));
  stroke-width: 4;
}

.number {
  fill: var(--text-dim);
  font-size: var(--small);
  text-anchor: middle;
}
</style>
