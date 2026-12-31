<script setup lang="ts">
import { computed, useId } from 'vue';
import { useSession } from '../../app/session';
import { pitchName } from '../../domain/pitch';
import { SCALE_IDS, SCALES, type ScaleId } from '../../domain/scales';
import ChoiceGroup from '../../ui/ChoiceGroup.vue';
import PopMenu from '../../ui/PopMenu.vue';

/** Escala marcada en el mástil y el teclado. Se guarda con cada canción: depende de su tono. */
const session = useSession();
const { store } = session;
const id = useId();
const roots = computed(() =>
  Array.from({ length: 12 }, (_, root) => ({ root, name: pitchName(root, store.latinNames) })),
);
const label = computed(() => {
  const { scale } = store;
  if (!scale) return 'Escala';
  const name = SCALES[scale.id].name.toLowerCase();
  return `Escala: ${pitchName(scale.root, store.latinNames)}, ${name}`;
});
const labels: [boolean, string][] = [
  [false, 'Notas'],
  [true, 'Intervalos'],
];
const picked = (event: Event) => (event.target as HTMLSelectElement).value;
const setRoot = (value: string) =>
  session.setScale(value ? { root: Number(value), id: store.scale?.id ?? 'major' } : null);
const setKind = (value: string) => {
  if (store.scale) session.setScale({ root: store.scale.root, id: value as ScaleId });
};
</script>

<template>
  <PopMenu solid :on="store.scale !== null" :label="label" title="Escala en el mástil y el teclado (E)" shortcut="scale">
    <template #icon>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 20h5v-5h5v-5h5V5h5" />
      </svg>
      Escala
    </template>
    <template #default="{ open }">
      <div v-if="open" class="menu">
        <label :for="`${id}-root`">Tónica</label>
        <select :id="`${id}-root`" :value="store.scale?.root ?? ''" @change="setRoot(picked($event))">
          <option value="">Ninguna</option>
          <option v-for="{ root, name } in roots" :key="root" :value="root">{{ name }}</option>
        </select>
        <label :for="`${id}-kind`">Escala</label>
        <select :id="`${id}-kind`" :disabled="!store.scale" :value="store.scale?.id ?? 'major'" @change="setKind(picked($event))">
          <option v-for="kind in SCALE_IDS" :key="kind" :value="kind">{{ SCALES[kind].name }}</option>
        </select>
        <ChoiceGroup v-if="store.scale" row class="labels" legend="Rotular con" :options="labels" :model-value="store.intervals" @update:model-value="session.setPreferences({ intervals: $event })" />
        <label class="chord">
          <input type="checkbox" :checked="store.chord" @change="session.toggleChord()" />
          Mostrar el acorde que suena
        </label>
      </div>
    </template>
  </PopMenu>
</template>

<style scoped>
.menu {
  display: grid;
  grid-template-columns: auto 1fr;
  align-items: center;
  gap: 0.5rem 1rem;
  width: 17rem;
  max-width: 100%;
}

.chord {
  display: none;
}

/* En un teléfono de pie su botón no cabe en la cabecera. */
@media (max-width: 459px) {
  .chord {
    display: flex;
    grid-column: 1 / -1;
    align-items: center;
    gap: 0.5rem;
    min-height: var(--control);
  }
}

.labels {
  grid-column: 1 / -1;
}
</style>
