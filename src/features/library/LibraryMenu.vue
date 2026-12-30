<script setup lang="ts">
import { shallowRef, useId, useTemplateRef } from 'vue';
import SongList from './SongList.vue';

const emit = defineEmits<{ pick: [] }>();
const id = useId();
const menu = useTemplateRef<HTMLDivElement>('menu');
const shown = shallowRef(false);

function pick() {
  menu.value?.hidePopover();
  emit('pick');
}
</script>

<template>
  <button type="button" class="open" :popovertarget="id" aria-label="Abrir" title="Abrir (O)" data-shortcut="open">
    <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M3 18V6a1 1 0 0 1 1-1h5l2 2.5h7a1 1 0 0 1 1 1V11M3 18l3-7h15.5l-3 7.4a1 1 0 0 1-.9.6H4a1 1 0 0 1-1-1z" />
    </svg>
  </button>
  <div :id="id" ref="menu" popover class="menu" @toggle="shown = ($event as ToggleEvent).newState === 'open'">
    <button type="button" class="pick" @click="pick">Elegir archivo</button>
    <SongList v-if="shown" class="list" @opened="menu?.hidePopover()" />
  </div>
</template>

<style scoped>
.open {
  display: grid;
  place-items: center;
  width: var(--control);
  padding: 0;
  anchor-name: --library;
}

.icon {
  width: 1.5rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linejoin: round;
}

.menu {
  /* Sin posicionamiento por ancla queda bajo la cabecera, a la derecha. */
  inset: 3.75rem 1rem auto auto;
  width: 22rem;
  max-width: calc(100vw - 2rem);
  max-height: calc(100dvh - 5rem);
  margin: 0;
  padding: 0.75rem;
  overflow: auto;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--ground);
  color: var(--text);
}

@supports (anchor-name: --a) {
  .menu {
    inset: auto;
    margin-top: 0.5rem;
    position-anchor: --library;
    position-area: bottom span-left;
    position-try-fallbacks: flip-inline;
  }
}

.pick {
  width: 100%;
}

.list {
  margin-top: 0.75rem;
}
</style>
