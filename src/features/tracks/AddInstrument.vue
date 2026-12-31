<script setup lang="ts">
import { computed, nextTick, onMounted, shallowRef, useTemplateRef } from 'vue';
import { findInstruments, matches } from '../../domain/instruments';

/** Los instrumentos que se pueden sumar a la canción, con búsqueda. */
const emit = defineEmits<{ pick: [program: number | 'drums'] }>();
const query = shallowRef('');
const families = computed(() => findInstruments(query.value));
/** No es un instrumento General MIDI: tiene su propio canal. */
const drums = computed(() => matches('Batería, percusión y tambores', query.value));
const search = useTemplateRef<HTMLInputElement>('search');

/** Enter elige el único que queda, o el primero. */
function pickFirst() {
  if (!query.value.trim()) return;
  const first = drums.value ? 'drums' : families.value[0]?.instruments[0]?.program;
  if (first !== undefined) emit('pick', first);
}

onMounted(async () => {
  await nextTick();
  search.value?.focus({ preventScroll: true });
});
</script>

<template>
  <div class="picker">
    <input ref="search" v-model="query" class="search" type="text" placeholder="Buscar instrumento" aria-label="Buscar instrumento" autocomplete="off" @keydown.enter="pickFirst" />
    <div class="list">
      <button v-if="drums" type="button" class="item" @click="emit('pick', 'drums')">Batería</button>
      <section v-for="family in families" :key="family.name" :aria-label="family.name">
        <h3 class="family">{{ family.name }}</h3>
        <button v-for="item in family.instruments" :key="item.program" type="button" class="item" @click="emit('pick', item.program)">{{ item.name }}</button>
      </section>
      <p v-if="!families.length && !drums" class="empty">Ningún instrumento se llama así.</p>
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
  height: min(22rem, 100dvh - 10rem);
  overflow: auto;
}

.family {
  position: sticky;
  top: 0;
  margin: 0;
  padding: 0.5rem 0.5rem 0.25rem;
  background: var(--ground);
  color: var(--text-dim);
  font-size: var(--small);
  font-weight: 400;
}

.item {
  display: block;
  width: 100%;
  height: 2rem;
  padding: 0 0.5rem;
  background: none;
  text-align: start;
}

.item:focus-visible {
  outline-offset: -2px;
}

.empty {
  padding: 0.5rem;
  color: var(--text-dim);
}

@media (pointer: coarse) {
  .item {
    height: 2.5rem;
  }
}
</style>
