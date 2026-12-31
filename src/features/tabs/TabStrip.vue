<script setup lang="ts">
import { nextTick, onMounted, useTemplateRef, watch } from 'vue';
import { useSession } from '../../app/session';
import { tabName } from '../../domain/tabs';

const session = useSession();
const { store } = session;
const strip = useTemplateRef<HTMLElement>('strip');
const current = () => strip.value?.querySelector<HTMLElement>('[aria-current]');

/** Entera, con su botón de cerrar. */
const reveal = () =>
  current()?.closest('.tab')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
watch(() => store.tab, reveal, { flush: 'post' });
onMounted(reveal);

async function close(id: string) {
  const hadFocus = strip.value?.contains(document.activeElement);
  await session.closeTab(id);
  await nextTick();
  // El botón enfocado ya no existe: el teclado sigue desde la pestaña a la vista.
  if (hadFocus) current()?.focus();
}

function onKeydown(event: KeyboardEvent, id: string) {
  if (event.key !== 'Delete') return;
  event.preventDefault();
  void close(id);
}
</script>

<template>
  <nav ref="strip" class="strip" :class="{ alone: store.tabs.length === 1 }" aria-label="Tablaturas abiertas">
    <ul class="tabs">
      <li v-for="tab in store.tabs" :key="tab.id" class="tab" :class="{ current: tab.id === store.tab }" @auxclick.middle.prevent="close(tab.id)">
        <button type="button" class="select" :aria-current="tab.id === store.tab ? 'page' : undefined" :aria-label="tabName(tab)" :title="[tabName(tab), tab.credits].filter(Boolean).join('\n')" @click="session.showTab(tab.id)" @keydown="onKeydown($event, tab.id)">
          <span class="name">{{ tab.title }}</span>
          <span v-if="tab.range" class="range">{{ tabName({ ...tab, title: '' }) }}</span>
          <span v-if="tab.credits" class="credits">{{ tab.credits }}</span>
        </button>
        <!-- La última no se cierra: siempre queda una canción a la vista. -->
        <button v-if="store.tabs.length > 1" type="button" class="close" :aria-label="`Cerrar: ${tabName(tab)}`" title="Cerrar" @click="close(tab.id)">
          <svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>
        </button>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.strip {
  flex: none;
  overflow: auto hidden;
  background: var(--well);
  scrollbar-width: none;
}

.tabs {
  display: flex;
  min-width: max-content;
  list-style: none;
}

.tab {
  display: flex;
  flex: none;
  color: var(--text-dim);
}

.current {
  background: var(--ground);
  color: var(--text);
}

.tab button {
  height: 2.25rem;
  border-radius: 0;
  background: none;
}

.tab button:focus-visible {
  outline-offset: -2px;
}

.select {
  display: flex;
  align-items: baseline;
  line-height: 2.25rem;
  gap: 0.5rem;
  max-width: min(24rem, 75vw);
  padding-inline: 1rem 0.25rem;
}

.select:last-child {
  padding-inline-end: 1rem;
}

.name,
.credits {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* El autor usa lo que deje libre el título. */
.name {
  flex: none;
  max-width: 100%;
}

.name:has(+ .range) {
  max-width: calc(100% - 4rem);
}

.credits {
  color: var(--text-dim);
  font-size: var(--small);
}

.range {
  flex: none;
  font-variant-numeric: tabular-nums;
}

.close {
  display: grid;
  place-items: center;
  width: 2.25rem;
  padding: 0;
}

.icon {
  width: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
}

/* Acostado, un teléfono no tiene alto que ceder: el nombre va en la barra. */
@media (max-height: 430px) {
  .alone {
    display: none;
  }
}

@media (hover: hover) {
  .tab button:hover {
    background: var(--surface-hover);
    color: var(--text);
  }
}
</style>
