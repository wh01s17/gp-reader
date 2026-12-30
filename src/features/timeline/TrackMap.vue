<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef, watchEffect } from 'vue';
import { useSession } from '../../app/session';
import type { PlayedBar } from '../../domain/types';
import { useSize } from '../../ui/useSize';

const props = defineProps<{ bars: PlayedBar[] }>();
const session = useSession();
const { store } = session;
const root = useTemplateRef<HTMLDivElement>('root');
const canvas = useTemplateRef<HTMLCanvasElement>('canvas');
const { width } = useSize(root);
const GAP = 2;
const row = computed(() => Math.max(7, Math.min(12, 120 / store.tracks.length)));
const height = computed(() => row.value * store.tracks.length);
const total = computed(() => props.bars.at(-1)?.end ?? 1);

watchEffect(() => {
  const context = canvas.value?.getContext('2d');
  // El lienzo no se entera de que cambian las variables CSS.
  if (!canvas.value || !context || !width.value || !store.theme) return;
  const scale = window.devicePixelRatio;
  canvas.value.width = width.value * scale;
  canvas.value.height = height.value * scale;
  context.scale(scale, scale);
  const colors = getComputedStyle(canvas.value);
  const x = (tick: number) => (tick / total.value) * width.value;
  store.tracks.forEach((track, i) => {
    const busiest = Math.max(1, ...track.notesPerBar);
    context.fillStyle = colors.getPropertyValue(i === store.track ? '--text' : '--line');
    for (const bar of props.bars) {
      const notes = track.notesPerBar[bar.barIndex] ?? 0;
      if (!notes) continue;
      context.globalAlpha = 0.3 + 0.7 * (notes / busiest);
      const left = x(bar.start);
      // Con muchos compases el espacio entre ellos se come el dibujo.
      const space = x(bar.end) - left > 5 ? 1 : 0;
      context.fillRect(left, i * row.value, x(bar.end) - left - space, row.value - GAP);
    }
  });
});

let stop = () => {};
onMounted(() => {
  stop = session.onPosition(({ tick }) => {
    root.value?.style.setProperty('--played', String(Math.min(1, tick / total.value)));
  });
});
onBeforeUnmount(() => stop());

function at(event: MouseEvent) {
  const box = root.value?.getBoundingClientRect();
  if (!box) return null;
  const tick = ((event.clientX - box.left) / box.width) * total.value;
  const track = Math.floor((event.clientY - box.top) / row.value);
  return { tick, track: Math.max(0, Math.min(store.tracks.length - 1, track)) };
}
function onClick(event: MouseEvent) {
  const target = at(event);
  if (!target) return;
  session.selectTrack(target.track);
  session.seekNear(target.tick);
}
function onPointermove(event: PointerEvent) {
  const target = at(event);
  if (!target || !root.value) return;
  const bar = props.bars.findLast((b) => b.start <= target.tick);
  root.value.title = `${store.tracks[target.track]?.name}, compás ${(bar?.barIndex ?? 0) + 1}`;
}
</script>

<template>
  <!-- Todo lo que hace el mapa está también en las pistas, la barra de posición y el teclado. -->
  <div ref="root" class="map" data-testid="map" aria-hidden="true" :style="{ height: `${height}px` }" @click="onClick" @pointermove="onPointermove">
    <canvas ref="canvas" class="canvas" />
    <div class="playhead" />
  </div>
</template>

<style scoped>
.map {
  position: relative;
  overflow: hidden;
  cursor: pointer;
  container-type: inline-size;
}

.canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.playhead {
  position: absolute;
  inset-block: 0;
  left: -1px;
  width: 2px;
  background: var(--speed);
  transform: translateX(calc(var(--played, 0) * 100cqw));
}
</style>
