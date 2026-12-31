<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useSession } from '../../app/session';

/** Qué banco de sonidos se usa, y cómo cambiarlo por uno propio. */
const session = useSession();
const { store } = session;
const picker = useTemplateRef<HTMLInputElement>('picker');

function onPick(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  // Para que elegir otra vez el mismo archivo también avise.
  input.value = '';
  if (file) session.loadSoundBank(file);
}
</script>

<template>
  <div class="bank">
    <p class="legend">Banco en uso</p>
    <p class="name" data-testid="bank">{{ store.bank?.name ?? 'GeneralUser GS (incluido)' }}</p>
    <p v-if="store.bank && !store.bank.click" class="hint">Este banco no trae el clic del metrónomo: con él, el metrónomo y la cuenta no suenan.</p>
    <p class="status" role="status">{{ store.bankLoading ? 'Cargando…' : store.bankMessage }}</p>
    <input ref="picker" type="file" accept=".sf2,.sf3" hidden data-testid="bank-file" @change="onPick" />
    <div class="actions">
      <button type="button" :disabled="store.bankLoading" @click="picker?.click()">Cargar un SoundFont</button>
      <button v-if="store.bank" type="button" :disabled="store.bankLoading" @click="session.resetSoundBank()">Volver al incluido</button>
    </div>
    <p class="hint">Archivos .sf2 y .sf3. Lo que tu banco no traiga suena con el incluido. Vale también al exportar el audio y se queda en este navegador.</p>
  </div>
</template>

<style scoped>
.legend,
.hint {
  color: var(--text-dim);
  font-size: var(--small);
}

.name {
  overflow-wrap: anywhere;
}

.status:not(:empty) {
  margin-top: 0.5rem;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem;
  margin: 0.75rem 0;
}
</style>
