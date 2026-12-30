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
  <div class="trainer" :class="{ on: store.trainerOn }" role="group" aria-label="Entrenador de velocidad">
    <button type="button" class="toggle" :aria-pressed="store.trainerOn" title="Subir la velocidad sola (Mayús+L)" @click="session.toggleTrainer()">
      Entrenador
    </button>
    <NumberField class="bound" caption="Desde" label="Velocidad inicial del entrenador" unit="%" :value="percent(store.trainer.from)" :min="min" :max="max" @commit="session.setTrainer({ from: $event / 100 })" />
    <NumberField class="bound" caption="Hasta" label="Velocidad final del entrenador" unit="%" :value="percent(store.trainer.to)" :min="min" :max="max" @commit="session.setTrainer({ to: $event / 100 })" />
    <NumberField class="bound" caption="Sube" label="Aumento por subida, en porcentaje" unit="%" :value="percent(store.trainer.step)" :min="1" :max="50" @commit="session.setTrainer({ step: $event / 100 })" />
    <NumberField class="bound" caption="Vueltas" label="Vueltas por subida" :value="store.trainer.lapsPerStep" :min="1" :max="99" @commit="session.setTrainer({ lapsPerStep: $event })" />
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

/* Teléfono: los campos se ven al encenderlo, bajo los dos botones. */
@media (max-width: 760px), (max-height: 430px) {
  .trainer {
    display: contents;
  }

  .toggle {
    grid-column: span 6;
    order: 1;
    width: auto;
  }

  .bound {
    --field-width: 100%;
    display: none;
    grid-column: span 3;
    order: 3;
  }

  .trainer.on .bound {
    display: grid;
  }
}

@media (min-width: 600px) and (max-width: 760px), (min-width: 600px) and (max-height: 430px) {
  .toggle {
    grid-column: span 2;
    padding: 0;
  }

  .bound {
    grid-column: span 2;
  }
}
</style>
