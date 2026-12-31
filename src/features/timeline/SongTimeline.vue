<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { canFullScreen } from '../../app/fullScreen';
import { useSession } from '../../app/session';
import { MAX_ZOOM, MIN_ZOOM, stepZoom } from '../../domain/view';
import PositionBar from './PositionBar.vue';
import SectionPicker from './SectionPicker.vue';
import SectionStrip from './SectionStrip.vue';
import TrackMap from './TrackMap.vue';

const session = useSession();
const { store } = session;
const bars = computed(() => (store.ready ? session.playedBars() : []));
const zoom = (direction: 1 | -1) => session.setZoom(stepZoom(store.sheetZoom, direction));
const fullScreenLabel = computed(() =>
  store.fullScreen ? 'Salir de pantalla completa' : 'Pantalla completa',
);
const time = useTemplateRef<HTMLSpanElement>('time');
const total = useTemplateRef<HTMLSpanElement>('total');

function clock(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

let stop = () => {};
onMounted(() => {
  stop = session.onPosition(({ tick, timeMs, endMs }) => {
    if (!time.value || !total.value) return;
    time.value.dataset.tick = String(tick);
    const elapsed = clock(timeMs);
    const duration = clock(endMs);
    if (time.value.textContent !== elapsed) time.value.textContent = elapsed;
    if (total.value.textContent !== duration) total.value.textContent = duration;
  });
});
onBeforeUnmount(() => stop());
</script>

<template>
  <div class="timeline">
    <template v-if="store.info?.sections.length">
      <SectionPicker />
      <SectionStrip class="inset" :bars="bars" />
    </template>
    <TrackMap v-if="store.map" class="inset" :bars="bars" />
    <span ref="time" class="elapsed" data-testid="time">0:00</span>
    <PositionBar />
    <span ref="total" class="duration">0:00</span>
    <button type="button" class="toggle zoom" aria-label="Alejar la hoja" title="Alejar la hoja" :disabled="store.sheetZoom <= MIN_ZOOM" @click="zoom(-1)">
      <svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M13 13l4 4M6 8.5h5" /><circle cx="8.5" cy="8.5" r="6" /></svg>
    </button>
    <button type="button" class="toggle zoom" aria-label="Acercar la hoja" title="Acercar la hoja" :disabled="store.sheetZoom >= MAX_ZOOM" @click="zoom(1)">
      <svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M13 13l4 4M6 8.5h5M8.5 6v5" /><circle cx="8.5" cy="8.5" r="6" /></svg>
    </button>
    <button type="button" class="toggle" :aria-pressed="store.map" aria-label="Mapa de la canción" title="Mapa de la canción (G)" @click="session.setPreferences({ map: !store.map })">
      <svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h6M12 5h5M3 10h3M9 10h8M3 15h9M15 15h2" /></svg>
    </button>
    <button v-if="canFullScreen()" type="button" class="toggle" :aria-label="fullScreenLabel" :title="`${fullScreenLabel} (Mayús + F)`" @click="session.setFullScreen(!store.fullScreen)">
      <svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path :d="store.fullScreen ? 'M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5' : 'M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5'" /></svg>
    </button>
  </div>
</template>

<style scoped>
.timeline {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) repeat(5, auto);
  align-items: center;
  gap: 0.25rem 0.625rem;
  font-variant-numeric: tabular-nums;
}

/* Alineado con el recorrido del punto de la barra de posición. */
.inset {
  grid-column: 2;
  margin: 0 7px;
}

.elapsed {
  grid-column: 1;
  min-width: 2.75rem;
  text-align: right;
  font-weight: 600;
}

.duration {
  color: var(--text-dim);
}

.toggle {
  display: grid;
  place-items: center;
  width: var(--control);
  height: 1.75rem;
  padding: 0;
}

@media (max-width: 760px), (max-height: 430px) {
  .timeline {
    column-gap: 0.25rem;
    font-size: var(--small);
  }

  .elapsed {
    min-width: 2rem;
  }
}

/* De pie en un teléfono la barra de posición necesita el ancho: queda en Ajustes. */
@media (max-width: 480px) {
  .zoom {
    display: none;
  }
}

.icon {
  width: 1.125rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
