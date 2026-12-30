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
  <div class="loop" role="group" aria-label="Bucle">
    <button type="button" class="toggle" :aria-pressed="store.loopOn" title="Repetir compases (L)" @click="session.toggleLoop()">
      Bucle
    </button>
    <NumberField caption="Del compás" label="Primer compás del bucle" :value="first" :min="1" :max="bars" @commit="setFirst" />
    <NumberField caption="Al compás" label="Último compás del bucle" :value="last" :min="1" :max="bars" @commit="setLast" />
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
</style>
