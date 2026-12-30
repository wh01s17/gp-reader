<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import NumberField from '../../ui/NumberField.vue';

const session = useSession();
const { store } = session;
const bars = computed(() => store.info?.barCount ?? 1);
const first = computed(() => (store.loop?.start ?? store.bar) + 1);
const last = computed(() => (store.loop?.end ?? store.bar) + 1);

const setFirst = (bar: number) => session.setLoop(bar - 1, Math.max(bar, last.value) - 1);
const setLast = (bar: number) => session.setLoop(Math.min(bar, first.value) - 1, bar - 1);
</script>

<template>
  <div class="loop" :class="{ on: store.loopOn }" role="group" aria-label="Bucle">
    <button type="button" class="toggle" :aria-pressed="store.loopOn" title="Repetir compases (L)" @click="session.toggleLoop()">
      Bucle
    </button>
    <NumberField class="bound" caption="Del compás" label="Primer compás del bucle" :value="first" :min="1" :max="bars" @commit="setFirst" />
    <NumberField class="bound" caption="Al compás" label="Último compás del bucle" :value="last" :min="1" :max="bars" @commit="setLast" />
  </div>
</template>

<style scoped>
.loop {
  --field-width: 4.5rem;
  display: flex;
  align-items: end;
  gap: 0.5rem;
}

.toggle {
  width: 6.5rem;
}

.toggle[aria-pressed="true"] {
  background: var(--loop);
  color: var(--on-loop);
}

/* Teléfono: los campos se ven al encenderlo, bajo los dos botones. */
@media (max-width: 760px), (max-height: 430px) {
  .loop {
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
    grid-column: span 6;
    order: 2;
  }

  .loop.on .bound {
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
