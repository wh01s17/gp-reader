<script setup lang="ts">
import SpeedControl from '../speed/SpeedControl.vue';
import SongTimeline from '../timeline/SongTimeline.vue';
import LoopControl from './LoopControl.vue';
import PlaybackControls from './PlaybackControls.vue';
import TrainerControl from './TrainerControl.vue';
</script>

<template>
  <section class="practice" aria-label="Controles de práctica">
    <SongTimeline class="wide" />
    <PlaybackControls />
    <SpeedControl />
    <LoopControl />
    <TrainerControl />
  </section>
</template>

<style scoped>
.practice {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 1rem 2.5rem;
  padding: 0.75rem 1rem 1rem;
}

.wide {
  flex: 1 0 100%;
}

/*
 * Teléfono. Doce columnas para que todo calce: los grupos del bucle y del entrenador se abren en ellas
 * (`display: contents`) y sus campos aparecen al encenderlos. Así la hoja conserva su lugar.
 */
@media (max-width: 760px), (max-height: 430px) {
  .practice {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 0.5rem;
    padding: 0.25rem 1rem 0.75rem;
  }

  .wide {
    grid-column: 1 / -1;
  }
}
</style>
