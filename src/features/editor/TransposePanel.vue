<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import { useSession } from '../../app/session';
import { beatsText, type TransposeScope } from '../../domain/editing';
import { rangeName } from '../../domain/tabs';
import ChoiceGroup from '../../ui/ChoiceGroup.vue';
import NumberField from '../../ui/NumberField.vue';
import PopMenu from '../../ui/PopMenu.vue';
import { useChosenBars } from './chosenBars';

/** Subir o bajar lo escrito. El tono de práctica es otra cosa: no cambia la canción. */
const session = useSession();
const { store } = session;
const bars = useChosenBars();
const chosen = computed(() => store.edit?.chosen ?? 0);
const wanted = shallowRef<TransposeScope>('bars');
/** Lo recién elegido manda hasta que se pida otra cosa. */
const scope = computed({
  get: () => (wanted.value === 'beats' && !chosen.value ? 'bars' : wanted.value),
  set: (value) => {
    wanted.value = value;
  },
});
const scopes = computed(() => {
  const track = store.tracks[store.edit?.cursor.track ?? 0];
  const all: [TransposeScope, string][] = [
    ['bars', rangeName(bars.value)],
    ['track', track?.name || 'Instrumento'],
    ['song', 'Toda la canción'],
  ];
  if (chosen.value) all.unshift(['beats', beatsText(chosen.value)]);
  return all;
});
const drums = computed(() => Boolean(store.edit?.drums) && scope.value !== 'song');
const STEPS = [
  [-12, 'Bajar una octava'],
  [-1, 'Bajar un semitono'],
  [1, 'Subir un semitono'],
  [12, 'Subir una octava'],
] as const;
const move = (semitones: number) =>
  session.edit((editor) => editor.transpose(semitones, scope.value, bars.value));

const near = shallowRef(5);
/** Ya estaba en el mejor lugar: sin decirlo, parecería que el botón no hace nada. */
const same = shallowRef(false);
const strings = computed(
  () =>
    scope.value === 'song' ||
    Boolean(store.tracks[store.edit?.cursor.track ?? 0]?.tuning.length && !store.edit?.drums),
);
const refinger = (fret: number | null) =>
  session.edit((editor) => {
    same.value = !editor.refinger(fret, scope.value, bars.value);
  });
const onOpen = () => {
  same.value = false;
  wanted.value = chosen.value ? 'beats' : 'bars';
};
</script>

<template>
  <PopMenu solid label="Transponer" title="Subir o bajar lo escrito, o tocarlo en otras cuerdas" :disabled="!store.edit" @open="onOpen">
    <template #icon>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 20V5M3 9l4-4 4 4M17 4v15m-4-4 4 4 4-4" /></svg>
      <span class="name">Transponer</span>
    </template>
    <template #default="{ open }">
      <div v-if="open" class="transpose">
        <ChoiceGroup v-model="scope" legend="Qué se cambia" :options="scopes" />
        <div class="steps">
          <button v-for="[semitones, name] in STEPS" :key="semitones" type="button" class="step" :disabled="drums" @click="move(semitones)">{{ name }}</button>
        </div>
        <p class="hint">{{ drums ? 'La batería no tiene alturas.' : scope === 'song' ? 'Cambia también la tonalidad. La batería queda igual.' : 'Lo que el instrumento no alcanza cambia de octava.' }}</p>
        <template v-if="strings">
          <p class="hint heading">Las mismas notas en otras cuerdas</p>
          <div class="steps">
            <button type="button" class="step" @click="refinger(null)">Donde sea más cómodo</button>
            <div class="near">
              <button type="button" class="step" @click="refinger(near)">Cerca del traste</button>
              <NumberField label="Traste donde tocar" :value="near" :min="1" :max="15" @commit="near = $event" />
            </div>
          </div>
          <p v-if="same" class="hint" role="status">Ya estaba en el mejor lugar.</p>
        </template>
      </div>
    </template>
  </PopMenu>
</template>

<style scoped>
/* En el teléfono, voces, elegir y transponer van en una fila. */
@media (max-width: 760px) {
  .name {
    display: none;
  }
}

.transpose {
  display: grid;
  gap: 0.75rem;
  width: 22rem;
  max-width: 100%;
}

.steps {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.25rem;
}

.step {
  padding: 0 0.5rem;
  font-size: var(--small);
}

.near {
  display: flex;
  align-items: stretch;
  gap: 2px;
}

.near .step {
  flex: 1;
  white-space: nowrap;
}

.heading {
  margin-top: 0.5rem;
}

.hint {
  margin: 0;
  color: var(--text-dim);
  font-size: var(--small);
}
</style>
