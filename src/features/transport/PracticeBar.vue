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
    <PlaybackControls class="transport-controls" />
    <div class="left">
      <SpeedControl class="tempo" />
      <LoopControl class="repeat" />
    </div>
    <TrainerControl class="training" />
  </section>
</template>

<style scoped>
.practice {
  --key-gap: clamp(0.25rem, 0.5vw, 0.625rem);
  display: grid;
  grid-template-columns: minmax(0, 1fr) max-content minmax(0, 1fr);
  align-items: end;
  gap: 0.625rem 1.5rem;
  padding: 0.625rem 1.25rem 1rem;
  border-top: 1px solid var(--surface-hover);
  background: color-mix(in srgb, var(--well) 60%, var(--ground));
}

.wide {
  grid-column: 1 / -1;
}

.left {
  display: flex;
  grid-area: 2 / 1;
  justify-self: end;
  align-items: end;
  gap: 1.25rem;
}

.repeat {
  order: -1;
}

.transport-controls {
  grid-area: 2 / 2;
}

.training {
  justify-self: start;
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

/* Con los iconos, la fila única no cabe. */
@container app (88.85rem <= width < 94.1rem) {
  .practice :deep(.mode svg) {
    display: none;
  }
}

/* En ventanas estrechas, bucle y entrenador comparten una segunda fila. */
@container app (width < 88.85rem) {
  .left {
    display: contents;
  }

  .tempo {
    grid-area: 2 / 1;
    justify-self: end;
  }

  .repeat,
  .training {
    grid-area: 3 / 1 / auto / -1;
  }

  .repeat {
    justify-self: end;
    margin-inline-end: calc(50% + 0.5rem);
  }

  .training {
    margin-inline-start: calc(50% + 0.5rem);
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

  .left {
    display: contents;
  }

  .practice > .transport-controls,
  .practice .tempo {
    grid-area: auto / span 6;
    justify-self: stretch;
  }

  .repeat,
  .training {
    grid-area: auto;
    margin: 0;
  }

  .practice :deep(.mode) {
    padding-inline: 0;
  }
}

@media (min-width: 600px) and (max-width: 760px), (min-width: 560px) and (max-height: 430px) {
  .practice > .transport-controls,
  .practice .tempo {
    grid-column: span 4;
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
