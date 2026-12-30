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
    <span class="divider" aria-hidden="true" />
    <SpeedControl />
    <span class="divider" aria-hidden="true" />
    <LoopControl />
    <span class="divider" aria-hidden="true" />
    <TrainerControl />
  </section>
</template>

<style scoped>
.practice {
  --key-gap: clamp(0.25rem, 0.5vw, 0.625rem);
  display: grid;
  grid-template-columns: max-content 1fr max-content 1fr max-content 1fr max-content;
  align-items: end;
  row-gap: 0.625rem;
  padding: 0.625rem 1.25rem 1rem;
  border-top: 1px solid var(--surface-hover);
  background: color-mix(in srgb, var(--well) 60%, var(--ground));
}

.wide {
  grid-column: 1 / -1;
}

.divider {
  justify-self: center;
  width: 1px;
  height: 3rem;
  background: var(--surface-hover);
}

.practice :deep(.mode) {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding-inline: clamp(0.625rem, 1vw, 1.25rem);
  font-weight: 600;
}

.practice :deep(.mode svg) {
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.practice :deep(.bound) {
  text-align: center;
  font-variant-numeric: tabular-nums;
}

/* En tableta se mantienen juntos el reproductor y la velocidad. */
@media (max-width: 1199px) {
  .practice {
    grid-template-columns: 1fr 1fr;
    justify-items: center;
  }

  .wide {
    justify-self: stretch;
  }

  .divider {
    display: none;
  }
}

/* Teléfono. Los campos de bucle y entrenador se abren en las mismas doce columnas. */
@media (max-width: 760px), (max-height: 430px) {
  .practice {
    grid-template-columns: repeat(12, minmax(0, 1fr));
    justify-items: stretch;
    gap: 0.5rem;
    padding: 0.25rem 0.75rem 0.75rem;
  }

  .divider {
    display: none;
  }

  .practice :deep(.mode) {
    padding-inline: 0;
  }
}

@media (min-width: 600px) and (max-width: 820px), (min-width: 560px) and (max-height: 430px) {
  .practice :deep(.mode svg) {
    display: none;
  }
}

@media (min-width: 560px) and (max-height: 350px) {
  .practice {
    row-gap: 0.25rem;
    padding-block: 0 0.25rem;
  }
}
</style>
