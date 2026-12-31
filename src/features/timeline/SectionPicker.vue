<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import { sectionAt } from '../../domain/sections';

/** Solo en un teléfono: sobre la barra de posición los nombres no caben. Se lee la actual y se elige de la lista. */
const session = useSession();
const { store } = session;
const sections = computed(() => store.info?.sections ?? []);
const current = computed(() => sectionAt(sections.value, store.bar));

function choose(event: Event) {
  const section = sections.value[Number((event.target as HTMLSelectElement).value)];
  if (section) session.goToSection(section);
}
</script>

<template>
  <div class="picker" role="group" aria-label="Secciones">
    <button type="button" class="step" aria-label="Sección anterior" :disabled="!store.ready" @click="session.stepSection(-1)">
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5 4 6l3.5 3.5" /></svg>
    </button>
    <select class="list" aria-label="Sección" :value="current ? sections.indexOf(current) : -1" :disabled="!store.ready" @change="choose">
      <!-- Antes de la primera no hay ninguna. -->
      <option v-if="!current" :value="-1" disabled>Secciones</option>
      <option v-for="(section, i) in sections" :key="section.start" :value="i">{{ section.name }} (compás {{ section.start + 1 }})</option>
    </select>
    <button type="button" class="step" aria-label="Sección siguiente" :disabled="!store.ready" @click="session.stepSection(1)">
      <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6 4.5 9.5" /></svg>
    </button>
  </div>
</template>

<style scoped>
.picker {
  display: none;
  grid-column: 1 / -1;
  gap: 0.25rem;
}

.step {
  display: grid;
  flex: none;
  place-items: center;
  width: var(--control);
  height: 100%;
  padding: 0;
}

.step svg {
  width: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.list {
  flex: 1;
  min-width: 0;
  height: 100%;
  font-weight: 600;
  text-overflow: ellipsis;
}

/* Teléfono */
@media (max-width: 760px), (max-height: 430px) {
  .picker {
    display: flex;
    height: 2.25rem;
  }
}

@media (max-height: 430px) {
  .picker {
    height: 1.75rem;
  }
}
</style>
