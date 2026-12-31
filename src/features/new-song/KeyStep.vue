<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import {
  ENSEMBLE_IDS,
  ENSEMBLES,
  type EnsembleId,
  STANDARD_BASS,
  STANDARD_GUITAR,
} from '../../domain/ensembles';
import { instrumentName } from '../../domain/instruments';
import { keyName, keySignatureText, type NewSong, STYLES } from '../../domain/newSong';
import { tuningLabel } from '../../domain/pitch';
import { presetsFor } from '../../domain/tunings';
import ChoiceGroup from '../../ui/ChoiceGroup.vue';

const props = defineProps<{ song: NewSong }>();
const emit = defineEmits<{ change: [part: Partial<NewSong>] }>();
const { store } = useSession();

const root = computed({
  get: () => props.song.key.root,
  set: (value: number) => emit('change', { key: { ...props.song.key, root: value } }),
});
const minor = computed({
  get: () => props.song.key.minor,
  set: (value: boolean) => emit('change', { key: { ...props.song.key, minor: value } }),
});
const ensembles = ENSEMBLE_IDS.map((id) => [id, ENSEMBLES[id].name] as const);
const ensemble = computed({
  get: () => props.song.ensemble,
  set: (value: EnsembleId) => emit('change', { ensemble: value }),
});
const partNames = computed(() =>
  ENSEMBLES[props.song.ensemble].parts.map(({ name }) => name).join(', '),
);
const roots = computed(() =>
  Array.from(
    { length: 12 },
    (_, i) => [i, keyName({ root: i, minor: props.song.key.minor }, store.latinNames)] as const,
  ),
);
const MODES = [
  [false, 'Mayor'],
  [true, 'Menor'],
] as const;

const SEVEN_STRINGS = [64, 59, 55, 50, 45, 40, 35];
const FIVE_STRINGS = [43, 38, 33, 28, 23];
const tunings = (...standards: number[][]) =>
  standards.flatMap((standard) =>
    presetsFor(standard).map(({ name, strings }) => ({
      strings,
      id: strings.join(),
      text: `${standard.length} cuerdas, ${name.toLowerCase()} (${tuningLabel(strings, store.latinNames)})`,
    })),
  );
const guitars = computed(() => tunings(STANDARD_GUITAR, SEVEN_STRINGS));
const basses = computed(() => tunings(STANDARD_BASS, FIVE_STRINGS));
const sounds = computed(() => {
  const { guitarSound, bassSound } = STYLES[props.song.style];
  return { guitar: instrumentName(guitarSound), bass: instrumentName(bassSound) };
});
const parse = (event: Event) => (event.target as HTMLSelectElement).value.split(',').map(Number);
const isOn = (event: Event) => (event.target as HTMLInputElement).checked;
/** Una canción sin instrumentos no se puede escribir. */
const only = computed(
  () =>
    [props.song.guitar, props.song.bass, props.song.piano, props.song.drums].filter(Boolean)
      .length === 1,
);
</script>

<template>
  <ChoiceGroup v-model="minor" class="mode" legend="Modo" :options="MODES" row />
  <div>
    <ChoiceGroup v-model="root" class="roots" legend="Tónica" :options="roots" row />
    <p class="hint">Armadura: {{ keySignatureText(song.key) }}</p>
  </div>
  <ChoiceGroup v-model="ensemble" legend="Instrumentos" :options="ensembles" columns />
  <p v-if="song.ensemble !== 'band'" class="hint">{{ partNames }}. Se ven todos juntos, y puedes agregar o quitar los que quieras.</p>
  <fieldset v-else class="parts">
    <legend class="legend">En la banda</legend>
    <div class="part">
      <label class="check"><input type="checkbox" :checked="Boolean(song.guitar)" :disabled="only && Boolean(song.guitar)" @change="emit('change', { guitar: isOn($event) ? STANDARD_GUITAR : null })" />Guitarra</label>
      <select v-if="song.guitar" aria-label="Afinación de la guitarra" :value="song.guitar.join()" @change="emit('change', { guitar: parse($event) })">
        <option v-for="tuning in guitars" :key="tuning.id" :value="tuning.id">{{ tuning.text }}</option>
      </select>
    </div>
    <div class="part">
      <label class="check"><input type="checkbox" :checked="Boolean(song.bass)" :disabled="only && Boolean(song.bass)" @change="emit('change', { bass: isOn($event) ? STANDARD_BASS : null })" />Bajo</label>
      <select v-if="song.bass" aria-label="Afinación del bajo" :value="song.bass.join()" @change="emit('change', { bass: parse($event) })">
        <option v-for="tuning in basses" :key="tuning.id" :value="tuning.id">{{ tuning.text }}</option>
      </select>
    </div>
    <div class="part">
      <label class="check"><input type="checkbox" :checked="song.piano" :disabled="only && song.piano" @change="emit('change', { piano: isOn($event) })" />Piano</label>
    </div>
    <div class="part">
      <label class="check"><input type="checkbox" :checked="song.drums" :disabled="only && song.drums" @change="emit('change', { drums: isOn($event) })" />Batería</label>
    </div>
    <p class="hint">
      Con este estilo suenan como {{ sounds.guitar.toLowerCase() }}<template v-if="song.bass"> y {{ sounds.bass.toLowerCase() }}</template>. Puedes cambiar los sonidos en el panel de pistas.
    </p>
  </fieldset>
</template>

<style scoped>
.mode {
  max-width: 16rem;
}

.hint {
  color: var(--text-dim);
  font-size: var(--small);
}

div > .hint {
  margin-top: 0.375rem;
}

.parts {
  display: grid;
  gap: 0.25rem;
  margin: 0;
  padding: 0;
  border: 0;
}

.legend {
  padding: 0;
  color: var(--text-dim);
  font-size: var(--small);
}

.part {
  display: grid;
  grid-template-columns: 7rem minmax(0, 1fr);
  align-items: center;
  min-height: var(--control);
}

.check {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  cursor: pointer;
}

.check input {
  width: 1rem;
  height: 1rem;
  margin: 0;
  accent-color: var(--text);
}

@media (width < 560px) {
  .roots :deep(.row) {
    grid-auto-flow: row;
    grid-template-columns: repeat(6, 1fr);
  }
}
</style>
