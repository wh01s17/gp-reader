<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';

const session = useSession();
const { store } = session;
const root = useTemplateRef<HTMLDivElement>('root');
const slider = useTemplateRef<HTMLInputElement>('slider');
const endTick = shallowRef(1);

// La posición llega varias veces por segundo: se escribe en el DOM sin pasar por la reactividad.
let stop = () => {};
onMounted(() => {
  stop = session.onPosition(({ tick, endTick: end }) => {
    endTick.value = end;
    if (!slider.value || !root.value) return;
    slider.value.max = String(end);
    slider.value.value = String(tick);
    root.value.style.setProperty('--played', String(end > 0 ? tick / end : 0));
  });
});
onBeforeUnmount(() => stop());

const loop = computed(() => {
  const span = store.ready && store.loop ? session.ticksOf(store.loop) : null;
  if (!span) return null;
  return {
    left: `${(span.start / endTick.value) * 100}%`,
    width: `${((span.end - span.start) / endTick.value) * 100}%`,
  };
});

function onKeydown(event: KeyboardEvent) {
  const forward = event.key === 'ArrowRight' || event.key === 'ArrowUp';
  const back = event.key === 'ArrowLeft' || event.key === 'ArrowDown';
  if (!forward && !back) return;
  event.preventDefault();
  session.step(forward ? 1 : -1, true);
}
</script>

<template>
  <div ref="root" class="position">
    <div class="line">
      <div v-if="loop" class="loop" :class="{ on: store.loopOn }" :style="loop" />
      <div class="played" />
    </div>
    <input
      ref="slider"
      class="slider"
      type="range"
      min="0"
      max="1"
      value="0"
      aria-label="Posición en la canción"
      :aria-valuetext="`Compás ${store.bar + 1} de ${store.info?.barCount}`"
      title="Ir a otra parte de la canción"
      :disabled="!store.ready"
      @input="session.seekNear(Number(($event.target as HTMLInputElement).value))"
      @pointerup="($event.target as HTMLInputElement).blur()"
      @keydown="onKeydown"
    />
  </div>
</template>

<style scoped>
.position {
  --thumb: 14px;
  --played: 0;
  position: relative;
  height: 1.5rem;
  padding: 0 calc(var(--thumb) / 2);
}

.line {
  position: relative;
  top: calc(50% - 3px);
  height: 6px;
  overflow: hidden;
  border-radius: 3px;
  background: var(--surface-hover);
}

.played {
  position: absolute;
  inset: 0;
  background: var(--text-dim);
  transform: scaleX(var(--played));
  transform-origin: left;
}

.loop {
  position: absolute;
  inset-block: 0;
  z-index: 1;
  min-width: 3px;
  background: var(--loop);
  opacity: 0.45;
}

.loop.on {
  opacity: 1;
}

.slider {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  margin: 0;
  background: none;
  appearance: none;
  cursor: pointer;
}

.slider::-webkit-slider-thumb {
  width: var(--thumb);
  height: var(--thumb);
  border-radius: 50%;
  background: var(--text);
  appearance: none;
}

.slider::-moz-range-thumb {
  width: var(--thumb);
  height: var(--thumb);
  border: 0;
  border-radius: 50%;
  background: var(--text);
}

/* Con el dedo cuesta más acertarle. */
@media (pointer: coarse) {
  .position {
    --thumb: 20px;
    height: 2rem;
  }
}
</style>
