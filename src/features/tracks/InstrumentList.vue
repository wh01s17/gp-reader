<script setup lang="ts">
import { computed, nextTick, onMounted, shallowRef, useId, useTemplateRef } from 'vue';
import { findInstruments, instrumentName } from '../../domain/instruments';

/** Los 128 instrumentos, con búsqueda. Se elige sin cerrar, para ir probando mientras suena. */
const props = defineProps<{
  /** `null`: el que trae la canción. */
  program: number | null;
  original: number;
}>();
const emit = defineEmits<{ pick: [program: number | null] }>();
const name = useId();
const query = shallowRef('');
const families = computed(() => findInstruments(query.value));
const list = useTemplateRef<HTMLDivElement>('list');
const search = useTemplateRef<HTMLInputElement>('search');

onMounted(async () => {
  await nextTick();
  search.value?.focus({ preventScroll: true });
  // Solo dentro de la lista: `scrollIntoView` movería también la página.
  const chosen = list.value?.querySelector<HTMLElement>('.choice:has(:checked)');
  if (list.value && chosen && props.program !== null)
    list.value.scrollTop = chosen.offsetTop - list.value.clientHeight / 2;
});

function enterList(event: KeyboardEvent) {
  const target =
    list.value?.querySelector<HTMLInputElement>('input:checked') ??
    list.value?.querySelector<HTMLInputElement>('input');
  if (!target) return;
  event.preventDefault();
  target.focus();
}

/** Tras un clic se suelta el foco, y Espacio vuelve a ser reproducir. Con las flechas se conserva. */
function onClick(event: MouseEvent) {
  if (event.detail) (event.currentTarget as HTMLElement).blur();
}
</script>

<template>
  <div class="picker">
    <input ref="search" v-model="query" class="search" type="text" placeholder="Buscar instrumento" aria-label="Buscar instrumento" autocomplete="off" @keydown.down="enterList" />
    <div ref="list" class="list" role="radiogroup" aria-label="Instrumento">
      <label v-if="!query.trim()" class="choice">
        <input type="radio" :name="name" :checked="program === null" @change="emit('pick', null)" @click="onClick" />
        <span>{{ instrumentName(original) }} (el de la canción)</span>
      </label>
      <template v-for="family in families" :key="family.name">
        <p class="family">{{ family.name }}</p>
        <label v-for="item in family.instruments" :key="item.program" class="choice">
          <input type="radio" :name="name" :checked="program === item.program" @change="emit('pick', item.program)" @click="onClick" />
          <span>{{ item.name }}</span>
        </label>
      </template>
      <p v-if="!families.length" class="empty">Ningún instrumento se llama así.</p>
    </div>
  </div>
</template>

<style scoped>
.picker {
  display: grid;
  gap: 0.5rem;
  width: 17rem;
  max-width: 100%;
}

.search {
  width: 100%;
  height: var(--control);
  padding: 0 0.75rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--well);
}

.search::placeholder {
  color: var(--text-dim);
  opacity: 1;
}

.list {
  position: relative;
  height: min(22rem, 100dvh - 10rem);
  overflow: auto;
}

.family {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 0.5rem 0.5rem 0.25rem;
  background: var(--ground);
  color: var(--text-dim);
  font-size: var(--small);
}

.choice {
  position: relative;
  display: flex;
  align-items: center;
  min-height: 2rem;
  padding: 0 0.5rem;
  border-radius: var(--radius);
  cursor: pointer;
}

.choice input {
  position: absolute;
  inset: 0;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.choice:has(:checked) {
  background: var(--text);
  color: var(--on-text);
}

.choice:has(:focus-visible) {
  outline: 2px solid var(--speed);
  outline-offset: -2px;
}

.empty {
  padding: 0.5rem;
  color: var(--text-dim);
}

@media (hover: hover) {
  .choice:hover:not(:has(:checked)) {
    background: var(--surface);
  }
}

@media (forced-colors: active) {
  .choice:has(:checked) {
    border: 2px solid Highlight;
  }
}
</style>
