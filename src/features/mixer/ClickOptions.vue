<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import {
  accentsOf,
  figureName,
  meterName,
  SUBDIVISIONS,
  type Subdivision,
  toggleAccent,
} from '../../domain/metronome';
import ChoiceGroup from '../../ui/ChoiceGroup.vue';

/** Subdivisión y acentos del metrónomo, para el compás en que está la canción. */
const session = useSession();
const { store } = session;
const meter = computed(() => store.info?.meters[store.bar] ?? { numerator: 4, denominator: 4 });
const accented = computed(() => accentsOf(meter.value, store.accents));
const figures = computed(() =>
  SUBDIVISIONS.map((n): [Subdivision, string] => [n, figureName(meter.value, n)]),
);
/** Quien lo configura quiere oírlo. */
const set = (change: Parameters<typeof session.setPreferences>[0]) =>
  session.setPreferences({ ...change, metronome: true });
</script>

<template>
  <div class="clicks">
    <ChoiceGroup legend="El clic marca" :options="figures" :model-value="store.subdivision" @update:model-value="set({ subdivision: $event })" />
    <fieldset class="accents" :class="{ threes: meter.numerator % 3 === 0 }">
      <legend>Acentos en {{ meterName(meter) }}</legend>
      <button v-for="beat in meter.numerator" :key="beat" type="button" :aria-pressed="accented.includes(beat - 1)" :aria-label="`Acento en el pulso ${beat}`" @click="set({ accents: toggleAccent(meter, store.accents, beat - 1) })">
        {{ beat }}
      </button>
    </fieldset>
  </div>
</template>

<style scoped>
.clicks {
  display: grid;
  gap: 0.75rem;
  width: 12rem;
}

.accents {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.25rem;
  margin: 0;
  padding: 0;
  border: 0;
}

/* 6/8, 9/8 y 12/8 se leen de a tres. */
.threes {
  grid-template-columns: repeat(3, 1fr);
}

.accents legend {
  padding: 0 0 0.25rem;
  color: var(--text-dim);
  font-size: var(--small);
}

.accents button {
  padding: 0;
}
</style>
