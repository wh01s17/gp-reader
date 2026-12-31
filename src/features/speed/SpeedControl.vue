<script setup lang="ts">
import { computed, useId } from 'vue';
import { useSession } from '../../app/session';
import { bpmRange, effectiveBpm, MAX_SPEED, MIN_SPEED, speedForBpm } from '../../domain/speed';
import NumberField from '../../ui/NumberField.vue';
import QuickNumber from '../../ui/QuickNumber.vue';

const session = useSession();
const { store } = session;
const percent = computed(() => Math.round(store.speed * 100));
const id = useId();
const bpm = computed(() => effectiveBpm(store.tempo, store.speed));
const range = computed(() => bpmRange(store.tempo));

function setBpm(value: number) {
  if (value !== bpm.value) session.setSpeed(speedForBpm(value, store.tempo));
}
</script>

<template>
  <div class="speed" role="group" aria-label="Velocidad">
    <button type="button" class="step" aria-label="Bajar velocidad 5 %" title="Más lento (-)" @click="session.nudgeSpeed(-1)">
      <svg class="sign" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /></svg>
    </button>
    <div class="amount">
    <QuickNumber
      :id="id"
      class="bpm"
      :text="`${bpm} BPM`"
      title="Elegir la velocidad en BPM"
      label="Velocidad en BPM"
      confirm="Confirmar BPM"
      after="BPM"
      :value="bpm"
      :min="range.min"
      :max="range.max"
      @commit="setBpm"
    />
    <NumberField
      class="percent"
      label="Velocidad en porcentaje"
      :describedby="id"
      unit="%"
      :value="percent"
      :min="MIN_SPEED * 100"
      :max="MAX_SPEED * 100"
      @commit="session.setSpeed($event / 100)"
    />
    </div>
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

.amount {
  display: grid;
  justify-items: center;
  gap: 0.125rem;
}

/* Al escribir es más ancho que el campo de abajo: sobresale parejo, sin separar los botones. */
.bpm {
  margin-inline: -3rem;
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

  .amount {
    flex: 1;
    min-width: 0;
  }

  .percent {
    --field-width: 100%;
    justify-self: stretch;
  }
}

@media (min-width: 600px) and (max-width: 760px), (min-width: 560px) and (max-height: 430px) {
  .speed {
    grid-column: span 4;
  }
}
</style>
