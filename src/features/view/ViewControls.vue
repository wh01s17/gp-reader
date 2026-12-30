<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import { toggleNotation } from '../../domain/view';

const session = useSession();
const { store } = session;
// Sin cuerdas no hay tablatura: esas pistas siempre van en partitura.
const stringed = computed(() => store.shown.some((i) => store.tracks[i]?.kind === 'stringed'));
const toggle = (part: 'tab' | 'score') =>
  session.setPreferences({ notation: toggleNotation(store.notation, part) });
</script>

<template>
  <div class="view">
    <div class="group" role="group" aria-label="Notación">
      <button type="button" :disabled="!stringed" :aria-pressed="stringed && store.notation !== 'score'" @click="toggle('tab')">
        Tablatura
      </button>
      <button type="button" :disabled="!stringed" :aria-pressed="!stringed || store.notation !== 'tab'" @click="toggle('score')">
        Partitura
      </button>
    </div>
    <div class="group" role="group" aria-label="Instrumentos">
      <button type="button" :aria-pressed="store.neck" title="Mostrar el mástil (F)" @click="session.setPreferences({ neck: !store.neck })">
        Mástil
      </button>
      <button type="button" :aria-pressed="store.keyboard" title="Mostrar el teclado (K)" @click="session.setPreferences({ keyboard: !store.keyboard })">
        Teclado
      </button>
    </div>
  </div>
</template>

<style scoped>
.view {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
}

.group {
  display: flex;
  gap: 0.25rem;
}
</style>
