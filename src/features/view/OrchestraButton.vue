<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';

/** Todos los instrumentos juntos en la hoja, como en una partitura de orquesta. */
const session = useSession();
const { store } = session;
const alone = computed(() => store.tracks.length < 2);
const title = computed(() => {
  if (store.orchestra) return 'Volver al instrumento elegido (Mayús + O)';
  return alone.value
    ? 'Esta canción tiene un solo instrumento'
    : 'Ver todos los instrumentos a la vez (Mayús + O)';
});
</script>

<template>
  <button type="button" class="orchestra" :aria-pressed="store.orchestra" :disabled="alone && !store.orchestra" :title="title" @click="session.setOrchestra(!store.orchestra)">
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 3c-2 0-2.5.5-2.5 2v14c0 1.5.5 2 2.5 2" />
      <path d="M8 5h13M8 8h13M8 11h13M8 15h13M8 18h13M8 21h13M8 5v16" stroke-width="1.4" />
    </svg>
    <span class="text">Orquesta</span>
  </button>
</template>

<style scoped>
.orchestra {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

svg {
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-width: 1.75;
}
</style>
