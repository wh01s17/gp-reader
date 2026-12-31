<script setup lang="ts">
import { useTemplateRef } from 'vue';
import { useSession } from '../../app/session';
import PopMenu from '../../ui/PopMenu.vue';
import StartIcon from '../../ui/StartIcon.vue';
import SongList from './SongList.vue';

/** Todo lo que se hace con la canción como archivo. */
defineEmits<{ pick: []; create: [] }>();
const session = useSession();
const { store } = session;
const picker = useTemplateRef<HTMLInputElement>('picker');

function onRecording(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  // Para poder elegir otra vez el mismo.
  input.value = '';
  if (file) void session.recording.add(file);
}
</script>

<template>
  <input ref="picker" type="file" accept="audio/*" hidden data-testid="recording-file" @change="onRecording" />
  <PopMenu solid flat label="Archivo" title="Archivo (O)" shortcut="open">
    <template #icon>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 18V6a1 1 0 0 1 1-1h5l2 2.5h7a1 1 0 0 1 1 1V11M3 18l3-7h15.5l-3 7.4a1 1 0 0 1-.9.6H4a1 1 0 0 1-1-1z" />
      </svg>
      <span class="word">Archivo</span>
    </template>
    <template #default="{ open, close }">
      <div class="file">
        <div class="commands">
          <button type="button" class="item" @click="close(), $emit('pick')"><StartIcon name="open" />Elegir archivo</button>
          <button type="button" class="item" title="Canción nueva" @click="close(), $emit('create')"><StartIcon name="new" />Nueva</button>
          <hr />
          <button type="button" class="item" title="Con tus cambios, si la editaste. Se abre aquí y en Guitar Pro 7 u 8" @click="close(), session.saveGp()">
            <StartIcon name="save" />Guardar como .gp<kbd aria-hidden="true">Ctrl + S</kbd>
          </button>
          <button type="button" class="item" data-shortcut="print" @click="close(), session.print()">
            <StartIcon name="print" />Imprimir o guardar como PDF<kbd aria-hidden="true">Ctrl + P</kbd>
          </button>
          <button type="button" class="item" @click="close(), session.saveMidi()"><StartIcon name="midi" />Exportar MIDI</button>
          <button type="button" class="item" :disabled="!store.ready || store.exporting !== null" @click="close(), session.saveAudio()">
            <StartIcon name="audio" />Exportar audio {{ store.loopOn ? 'del bucle' : '' }} (WAV)
          </button>
          <p class="hint">El audio sale con tu mezcla y a velocidad original: silencia una pista para tocarla tú.</p>
          <hr />
          <button type="button" class="item" :disabled="!store.songId" title="Un MP3 u otro audio de la canción, para tocar encima. No sale de este navegador" @click="picker?.click(), close()">
            <StartIcon name="recording" />{{ store.recording ? 'Cambiar la grabación' : 'Tocar con una grabación' }}
          </button>
        </div>
        <section class="recent" aria-label="Recientes">
          <h2 class="heading">Recientes</h2>
          <SongList v-if="open" @opened="close()" />
        </section>
      </div>
    </template>
  </PopMenu>
</template>

<style scoped>
.file {
  display: grid;
  grid-template-columns: 18.5rem 18rem;
  gap: 1rem;
  max-width: 100%;
}

.commands {
  display: grid;
  align-content: start;
}

.item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0 0.5rem;
  background: none;
  text-align: start;
}

.item kbd {
  margin-inline-start: auto;
  color: var(--text-dim);
  font: inherit;
  font-size: var(--small);
}

hr {
  width: 100%;
  margin: 0.5rem 0;
  border: 0;
  border-top: 1px solid var(--surface-hover);
}

.hint {
  padding: 0 0.5rem 0 2.5rem;
  color: var(--text-dim);
  font-size: var(--small);
}

.recent {
  max-height: min(24rem, 100dvh - 7rem);
  overflow: auto;
}

.heading {
  padding: 0.5rem 0.75rem;
  color: var(--text-dim);
  font-size: var(--small);
  font-weight: 400;
}

@media (max-width: 760px), (max-height: 430px) {
  .file {
    grid-template-columns: minmax(0, 1fr);
    width: 20rem;
  }

  .recent {
    max-height: none;
  }
}

/* Con el dedo no hay atajos. */
@media (pointer: coarse) {
  .item kbd {
    display: none;
  }
}
</style>
