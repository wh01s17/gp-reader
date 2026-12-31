<script setup lang="ts">
import { useSession } from '../../app/session';

/** Escribir con un teclado MIDI de verdad. */
const session = useSession();
const { store } = session;

function onToggle(event: Event) {
  const input = event.target as HTMLInputElement;
  // Hasta que el navegador dé permiso, sigue como estaba.
  const wanted = input.checked;
  input.checked = !wanted;
  void session.setMidiInput(wanted);
}
</script>

<template>
  <div class="midi">
    <label class="check">
      <input type="checkbox" :checked="store.midiKeyboards !== null" @change="onToggle" />
      Escribir con un teclado MIDI
    </label>
    <p v-if="store.midiKeyboards" class="hint" role="status">{{ store.midiKeyboards.length ? `Conectado: ${store.midiKeyboards.join(', ')}` : 'Ninguno conectado. Enchúfalo y aparecerá aquí.' }}</p>
    <p v-else-if="store.midiMessage" class="hint" role="alert">{{ store.midiMessage }}</p>
    <p class="hint">Al editar, lo que tocas se escribe con la figura elegida. Las teclas juntas forman un acorde, y al soltarlas pasas al tiempo siguiente.</p>
  </div>
</template>

<style scoped>
.midi {
  display: grid;
  gap: 0.375rem;
}

.check {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2rem;
  cursor: pointer;
}

.check input {
  width: 1rem;
  height: 1rem;
  margin: 0;
  accent-color: var(--text);
}

.hint {
  color: var(--text-dim);
  font-size: var(--small);
}
</style>
