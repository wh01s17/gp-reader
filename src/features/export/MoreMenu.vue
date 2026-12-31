<script setup lang="ts">
import { useSession } from '../../app/session';
import PopMenu from '../../ui/PopMenu.vue';

defineEmits<{ help: []; about: [] }>();
const session = useSession();
const { store } = session;
</script>

<template>
  <PopMenu label="Más opciones">
    <template #icon>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5" /></svg>
    </template>
    <template #default="{ close }">
      <div class="items">
        <button type="button" class="item" @click="close(), session.openTuner()">Afinador</button>
        <button type="button" class="item" data-shortcut="print" @click="close(), session.print()">
          Imprimir o guardar como PDF
        </button>
        <button type="button" class="item" @click="close(), session.saveGp()">Guardar como .gp</button>
        <p class="hint">Con tus cambios, si la editaste. Se abre aquí y en Guitar Pro 7 u 8.</p>
        <button type="button" class="item" @click="close(), session.saveMidi()">Exportar MIDI</button>
        <button type="button" class="item" :disabled="!store.ready || store.exporting !== null" @click="close(), session.saveAudio()">
          Exportar audio {{ store.loopOn ? 'del bucle' : '' }} (WAV)
        </button>
        <p class="hint">El audio sale con tu mezcla y a velocidad original: silencia una pista para tocarla tú.</p>
        <button type="button" class="item" data-shortcut="help" @click="close(), $emit('help')">
          Atajos de teclado
        </button>
        <button type="button" class="item" @click="close(), $emit('about')">Acerca de GP Reader</button>
      </div>
    </template>
  </PopMenu>
</template>

<style scoped>
.items {
  display: grid;
  width: 18rem;
  max-width: 100%;
}

.item {
  background: none;
  text-align: left;
}

.hint {
  padding: 0 0.75rem 0.75rem;
  color: var(--text-dim);
  font-size: var(--small);
}
</style>
