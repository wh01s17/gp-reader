<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';

const session = useSession();
const { store } = session;
const time = useTemplateRef<HTMLSpanElement>('time');
const total = useTemplateRef<HTMLSpanElement>('total');

const clock = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

// Llega varias veces por segundo: se escribe en el DOM sin pasar por la reactividad.
let stop = () => {};
onMounted(() => {
  stop = session.onPosition(({ tick, timeMs, endMs }) => {
    if (!time.value) return;
    time.value.textContent = clock(timeMs);
    if (total.value) total.value.textContent = ` de ${clock(endMs)}`;
    time.value.dataset.tick = String(tick);
  });
});
onBeforeUnmount(() => stop());
</script>

<template>
  <div class="playback" role="group" aria-label="Reproducción">
    <button type="button" class="start" aria-label="Volver al inicio" title="Volver al inicio (Inicio)" @click="session.toStart()">
      <svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4h2.5v12H4zM16 4v12l-8.5-6z" /></svg>
    </button>
    <button
      type="button"
      class="play"
      :aria-label="store.playing ? 'Pausar' : 'Reproducir'"
      title="Reproducir o pausar (Espacio)"
      :disabled="!store.ready"
      @click="session.togglePlay()"
    >
      <svg class="icon" viewBox="0 0 20 20" aria-hidden="true">
        <path v-if="store.playing" d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z" />
        <path v-else d="M6 3.5v13l10.5-6.5z" />
      </svg>
    </button>
    <p class="position">
      <span class="bar">Compás {{ store.bar + 1 }} de {{ store.info?.barCount }}</span>
      <span class="time"><span ref="time" data-testid="time">0:00</span><span ref="total" class="total" /></span>
    </p>
  </div>
</template>

<style scoped>
.playback {
  display: flex;
  align-items: end;
  gap: 0.5rem;
}

.start,
.play {
  display: grid;
  place-items: center;
  padding: 0;
}

.start {
  width: var(--control);
}

.play {
  width: 4rem;
}

.play:not(:disabled) {
  background: var(--text);
  color: var(--on-text);
}

@media (hover: hover) {
  .play:hover:not(:disabled) {
    background: color-mix(in srgb, var(--text) 85%, var(--ground));
  }
}

.icon {
  width: 1.25rem;
  fill: currentColor;
}

.position {
  display: grid;
  align-content: space-between;
  height: var(--control);
  min-width: 8.5rem;
  line-height: 1.15;
  margin-left: 0.5rem;
  font-variant-numeric: tabular-nums;
}

.time {
  color: var(--text-dim);
  font-size: var(--small);
}

/* Teléfono: la posición va sobre los botones, a la altura de los BPM. */
@media (max-width: 760px), (max-height: 430px) {
  .playback {
    flex-wrap: wrap;
    grid-column: span 6;
    gap: 0.25rem;
  }

  .position {
    display: flex;
    flex: 1 0 100%;
    justify-content: space-between;
    order: -1;
    height: auto;
    min-width: 0;
    margin: 0;
    color: var(--text-dim);
    font-size: var(--small);
    line-height: 1;
    white-space: nowrap;
  }

  .total {
    display: none;
  }

  .play {
    flex: 1;
  }
}

@media (min-width: 600px) and (max-width: 760px), (min-width: 600px) and (max-height: 430px) {
  .playback {
    grid-column: span 4;
  }
}
</style>
