<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import { effectiveBpm, MAX_SPEED, MIN_SPEED } from '../../domain/speed';
import NumberField from '../../ui/NumberField.vue';

const session = useSession();
const { store } = session;
const percent = computed(() => Math.round(store.speed * 100));
const bpm = computed(() => `${effectiveBpm(store.tempo, store.speed)} BPM`);
</script>

<template>
  <div class="speed" role="group" aria-label="Velocidad">
    <button type="button" class="step" aria-label="Bajar velocidad 5 %" title="Más lento (-)" @click="session.nudgeSpeed(-1)">
      <svg class="sign" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /></svg>
    </button>
    <NumberField
      class="percent"
      label="Velocidad en porcentaje"
      :caption="bpm"
      caption-informs
      unit="%"
      :value="percent"
      :min="MIN_SPEED * 100"
      :max="MAX_SPEED * 100"
      @commit="session.setSpeed($event / 100)"
    />
    <button type="button" class="step" aria-label="Subir velocidad 5 %" title="Más rápido (+)" @click="session.nudgeSpeed(1)">
      <svg class="sign" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4v12" /></svg>
    </button>
  </div>
</template>

<style scoped>
.speed {
  display: flex;
  align-items: end;
  gap: 0.5rem;
}

.step {
  display: grid;
  place-items: center;
  width: var(--control);
  padding: 0;
}

.sign {
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.25;
  stroke-linecap: round;
}

.percent {
  --field-width: 6rem;
  text-align: center;
}

.percent :deep(.box) {
  font-size: var(--large);
  font-weight: 700;
}

.percent :deep(.input),
.percent :deep(.unit) {
  color: var(--speed);
}

/* Teléfono */
@media (max-width: 760px), (max-height: 430px) {
  .speed {
    grid-column: span 6;
    gap: 0.25rem;
  }

  .step {
    flex: none;
  }

  .percent {
    --field-width: 100%;
    flex: 1;
    min-width: 0;
  }
}

@media (min-width: 600px) and (max-width: 760px), (min-width: 600px) and (max-height: 430px) {
  .speed {
    grid-column: span 4;
  }
}
</style>
