<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import PositionBar from './PositionBar.vue';
import SectionStrip from './SectionStrip.vue';
import TrackMap from './TrackMap.vue';

const session = useSession();
const { store } = session;
const bars = computed(() => (store.ready ? session.playedBars() : []));
</script>

<template>
  <div class="timeline">
    <SectionStrip v-if="store.info?.sections.length" class="inset" :bars="bars" />
    <TrackMap v-if="store.map" class="inset" :bars="bars" />
    <PositionBar class="seek-row" />
    <button type="button" class="toggle" :aria-pressed="store.map" aria-label="Mapa de la canción" title="Mapa de la canción (G)" @click="session.setPreferences({ map: !store.map })">
      <svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 5h6M12 5h5M3 10h3M9 10h8M3 15h9M15 15h2" /></svg>
    </button>
  </div>
</template>

<style scoped>
.timeline {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 0.25rem 0.75rem;
}

/* Alineado con el recorrido del punto de la barra de posición. */
.inset {
  grid-column: 1;
  margin: 0 7px;
}

.seek-row {
  grid-column: 1;
}

.toggle {
  display: grid;
  grid-column: 2;
  place-items: center;
  width: var(--control);
  height: 1.75rem;
  padding: 0;
}

.icon {
  width: 1.125rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}
</style>
