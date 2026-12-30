<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import { toggleNotation } from '../../domain/view';
import { onPhone } from '../../ui/phone';

const session = useSession();
const { store } = session;
// Sin cuerdas no hay tablatura: esas pistas siempre van en partitura.
const stringed = computed(() => store.shown.some((i) => store.tracks[i]?.kind === 'stringed'));
const toggle = (part: 'tab' | 'score') =>
  session.setPreferences({ notation: toggleNotation(store.notation, part) });
/** En un teléfono caben la hoja y un panel: al abrir uno se cierra el otro. */
function toggleBoard(board: 'neck' | 'keyboard') {
  const on = !store[board];
  const other = board === 'neck' ? 'keyboard' : 'neck';
  session.setPreferences({ [board]: on, ...(on && onPhone() && { [other]: false }) });
}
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
    <div class="group boards" role="group" aria-label="Instrumentos">
      <button type="button" :aria-pressed="store.neck" title="Mostrar el mástil (F)" @click="toggleBoard('neck')">
        Mástil
      </button>
      <button type="button" :aria-pressed="store.keyboard" title="Mostrar el teclado (K)" @click="toggleBoard('keyboard')">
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

/* Teléfono */
@media (max-width: 760px), (max-height: 430px) {
  .view {
    flex: 1 0 auto;
    gap: 0.5rem;
  }

  .group {
    flex: 1 0 auto;
  }

  .group > button {
    flex: 1 0 auto;
    padding: 0 0.5rem;
  }
}

/* Acostado no caben la hoja y un mástil. */
@media (max-height: 430px) {
  .view {
    flex: none;
  }

  .boards {
    display: none;
  }
}
</style>
