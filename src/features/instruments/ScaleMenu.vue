<script setup lang="ts">
import { computed, shallowRef, useId } from 'vue';
import { useSession } from '../../app/session';
import { pitchName } from '../../domain/pitch';
import { type ScaleMatch, shareText } from '../../domain/scaleFinder';
import { SCALE_IDS, SCALES, type ScaleId } from '../../domain/scales';
import { rangeName } from '../../domain/tabs';
import type { BarRange } from '../../domain/types';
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

/** Lo encontrado y dónde se buscó. */
const found = shallowRef<{ where: string; matches: ScaleMatch[] } | null>(null);
const drums = computed(() => store.tracks[store.track]?.kind === 'percussion');
const search = (range: BarRange | null) => {
  const where = range ? rangeName(range) : 'Toda la pista';
  found.value = { where, matches: session.matchScales(range) };
};
const nameOf = ({ root, id: kind }: ScaleMatch) =>
  `${pitchName(root, store.latinNames)}, ${SCALES[kind].name.toLowerCase()}`;
const isOn = ({ root, id: kind }: ScaleMatch) =>
  store.scale?.root === root && store.scale.id === kind;
</script>

<template>
  <PopMenu solid :on="store.scale !== null" :label="label" title="Escala en el mástil y el teclado (E)" shortcut="scale" @open="found = null">
    <template #icon>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 20h5v-5h5v-5h5V5h5" />
      </svg>
      <span class="text">Escala</span>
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
        <section class="finder" aria-label="Buscar la escala">
          <p class="caption">Buscar la escala de lo que se toca</p>
          <div class="where">
            <button v-if="store.loop" type="button" :disabled="drums" @click="search(store.loop)">{{ rangeName(store.loop) }}</button>
            <button type="button" :disabled="drums" @click="search(null)">Toda la pista</button>
          </div>
          <p v-if="drums" class="caption">La batería no tiene alturas.</p>
          <p v-else-if="!store.loop && !found" class="caption">Arrastra sobre los compases de la hoja para buscar solo ahí.</p>
          <div v-if="found" role="status">
            <p class="caption">{{ found.matches.length ? found.where : `${found.where}: ninguna escala calza con esas notas.` }}</p>
            <button v-for="match in found.matches" :key="`${match.root}${match.id}`" type="button" class="match" :aria-pressed="isOn(match)" @click="session.setScale({ root: match.root, id: match.id })">
              <span>{{ nameOf(match) }}</span>
              <span class="share">{{ shareText(match.share) }}</span>
            </button>
          </div>
        </section>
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
  width: 20rem;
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

.finder,
.finder > [role='status'] {
  display: grid;
  gap: 2px;
}

.finder {
  grid-column: 1 / -1;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

.caption {
  color: var(--text-dim);
  font-size: var(--small);
}

.where {
  display: flex;
  gap: 2px;
}

.where button {
  flex: 1;
}

.match {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  text-align: start;
}

.match .share {
  flex: none;
  font-size: var(--small);
  opacity: 0.75;
}

.labels {
  grid-column: 1 / -1;
}
</style>
