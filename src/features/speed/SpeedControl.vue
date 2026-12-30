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
    <button type="button" class="step reset" aria-label="Restablecer velocidad" title="Velocidad original (0)" :disabled="store.speed === 1 && !store.trainerOn" @click="session.setSpeed(1)">
      <svg class="sign" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 4v6h6M3.5 10a9 9 0 1 1 1.2 7" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.speed {
  display: flex;
  align-items: end;
  gap: var(--key-gap);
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
  stroke-linejoin: round;
}

.percent {
  --field-width: clamp(4.75rem, 7vw, 6.5rem);
  text-align: center;
}

.percent :deep(.box) {
  border-color: color-mix(in srgb, var(--speed) 70%, var(--ground));
  font-size: var(--large);
  font-weight: 700;
}

.percent :deep(.input),
.percent :deep(.unit) {
  color: var(--speed);
}

.percent :deep(.box:focus-within) {
  border-color: var(--speed);
  outline: 1px solid var(--speed);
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

  .reset {
    display: none;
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
