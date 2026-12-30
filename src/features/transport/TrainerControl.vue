<script setup lang="ts">
import { useSession } from '../../app/session';
import { MAX_SPEED, MIN_SPEED } from '../../domain/speed';
import NumberField from '../../ui/NumberField.vue';

const session = useSession();
const { store } = session;
const percent = (value: number) => Math.round(value * 100);
const min = percent(MIN_SPEED);
const max = percent(MAX_SPEED);
</script>

<template>
  <div class="trainer" role="group" aria-label="Entrenador de velocidad">
    <button type="button" class="toggle" :aria-pressed="store.trainerOn" title="Subir la velocidad sola (Mayús+L)" @click="session.toggleTrainer()">
      Entrenador
    </button>
    <NumberField caption="Desde" label="Velocidad inicial del entrenador" unit="%" :value="percent(store.trainer.from)" :min="min" :max="max" @commit="session.setTrainer({ from: $event / 100 })" />
    <NumberField caption="Hasta" label="Velocidad final del entrenador" unit="%" :value="percent(store.trainer.to)" :min="min" :max="max" @commit="session.setTrainer({ to: $event / 100 })" />
    <NumberField caption="Sube" label="Aumento por subida, en porcentaje" unit="%" :value="percent(store.trainer.step)" :min="1" :max="50" @commit="session.setTrainer({ step: $event / 100 })" />
    <NumberField caption="Vueltas" label="Vueltas por subida" :value="store.trainer.lapsPerStep" :min="1" :max="99" @commit="session.setTrainer({ lapsPerStep: $event })" />
  </div>
</template>

<style scoped>
.trainer {
  display: flex;
  align-items: end;
  gap: 0.5rem;
}

.toggle {
  width: 6.5rem;
}

.toggle[aria-pressed="true"] {
  background: var(--speed);
  color: var(--on-speed);
}

@media (max-width: 480px) {
  .trainer {
    flex-wrap: wrap;
  }

  .toggle {
    width: 100%;
  }
}
</style>
