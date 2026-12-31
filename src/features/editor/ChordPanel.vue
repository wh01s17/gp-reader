<script setup lang="ts">
import { computed, shallowRef, useId } from 'vue';
import { useSession } from '../../app/session';
import {
  CHORD_TYPES,
  type Chord,
  type ChordShape,
  chordName,
  chordShape,
  identifyChord,
  rootName,
} from '../../domain/chords';
import { closedChords, type Frets, fretsText, voicings } from '../../domain/voicings';
import PopMenu from '../../ui/PopMenu.vue';
import ChordDiagram from '../instruments/ChordDiagram.vue';

/** Elegir un acorde y escribirlo en el tiempo del cursor, con una de sus formas de tocarlo. */
const session = useSession();
const { store } = session;
const id = useId();
const chord = shallowRef<Chord>({ root: 0, type: '', bass: null });
const diagram = shallowRef(true);
const track = computed(() => store.tracks[store.edit?.cursor.track ?? 0]);
const flats = computed(() => (store.edit?.marks.key.fifths ?? 0) < 0);
const PITCHES = Array.from({ length: 12 }, (_, pitch) => pitch);
const pitchText = (pitch: number) => rootName(pitch, store.latinNames, flats.value);
const nameOf = (change: Partial<Chord> = {}) =>
  chordName({ ...chord.value, ...change }, store.latinNames, flats.value);
/** En la hoja van siempre con letras, como en cualquier cancionero. */
const sheetName = computed(() => chordName(chord.value, false, flats.value));

/** Parte de lo que ya hay escrito, si es un acorde. */
function onOpen(): void {
  const [found] = identifyChord(store.edit?.pitches ?? []);
  if (found) chord.value = found;
}
const setRoot = (root: number) => {
  chord.value = { ...chord.value, root, bass: null };
};
const setBass = (event: Event) => {
  const { value } = event.target as HTMLSelectElement;
  chord.value = { ...chord.value, bass: value ? Number(value) : null };
};

const shapes = computed(() =>
  track.value?.tuning.length ? voicings(track.value.tuning, track.value.capo, chord.value) : [],
);
const drawn = (frets: Frets): ChordShape =>
  chordShape(
    frets.map((fret, i) => ({ string: i + 1, fret, isDead: false })),
    frets.length,
    0,
  );
const turns = computed(() => closedChords(chord.value));
const turnName = (i: number) => (i ? `${i}.ª inversión` : 'Fundamental');
const write = (sound: { frets?: Frets; midis?: number[] }) =>
  session.edit((editor) =>
    editor.writeChord({ name: sheetName.value, diagram: diagram.value, ...sound }),
  );
</script>

<template>
  <PopMenu solid label="Escribir acorde" title="Elegir un acorde y escribirlo aquí" :disabled="!store.edit || store.edit.drums" @open="onOpen">
    <template #icon>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h14M5 5v15M9.7 5v15M14.3 5v15M19 5v15M5 12.5h14M5 20h14" /></svg>
      <span class="name">Acordes</span>
    </template>
    <template #default="{ open }">
      <div v-if="open && store.edit" class="chords">
        <div class="roots" role="group" aria-label="Nota del acorde">
          <button v-for="pitch in PITCHES" :key="pitch" type="button" class="small" :aria-pressed="chord.root === pitch" @click="setRoot(pitch)">{{ pitchText(pitch) }}</button>
        </div>
        <div class="types" role="group" aria-label="Tipo de acorde">
          <button v-for="type in CHORD_TYPES" :key="type" type="button" class="small" :aria-pressed="chord.type === type" @click="chord = { ...chord, type }">{{ nameOf({ type, bass: null }) }}</button>
        </div>
        <div class="line">
          <label :for="`${id}-bass`">Bajo</label>
          <select :id="`${id}-bass`" :value="chord.bass ?? ''" @change="setBass">
            <option value="">El del acorde</option>
            <template v-for="pitch in PITCHES" :key="pitch">
              <option v-if="pitch !== chord.root" :value="pitch">{{ pitchText(pitch) }}</option>
            </template>
          </select>
          <label v-if="track?.tuning.length" class="check"><input v-model="diagram" type="checkbox" /> Dibujarlo al inicio de la hoja</label>
        </div>
        <div v-if="track?.tuning.length" class="shapes" role="group" :aria-label="`Formas de ${nameOf()}`">
          <button v-for="frets in shapes" :key="fretsText(frets)" type="button" class="shape" :aria-label="`${nameOf()}, ${fretsText(frets)}`" :title="fretsText(frets)" @click="write({ frets })">
            <ChordDiagram :shape="drawn(frets)" :left-handed="store.leftHanded" />
          </button>
          <p v-if="!shapes.length" class="none">Este instrumento no tiene cuerdas para tocar {{ nameOf() }} completo.</p>
        </div>
        <div v-else class="turns" role="group" :aria-label="`Formas de ${nameOf()}`">
          <button v-for="(midis, i) in turns" :key="i" type="button" class="small" @click="write({ midis })">{{ turnName(i) }}</button>
        </div>
        <div class="line">
          <button type="button" class="small" :disabled="store.edit.text === null" @click="session.edit((e) => e.words.nameChord(sheetName))">Solo el nombre</button>
          <button type="button" class="small" :disabled="!store.edit.chord" @click="session.edit((e) => e.words.nameChord(null))">Quitar el nombre</button>
        </div>
      </div>
    </template>
  </PopMenu>
</template>

<style scoped>
/* En el teléfono, el icono basta: voces y botones van en una fila. */
@media (max-width: 760px) {
  .name {
    display: none;
  }
}

.chords {
  display: grid;
  gap: 0.75rem;
  width: 27rem;
  max-width: 100%;
  font-size: var(--small);
}

.roots,
.types {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 2px;
}

.line select {
  width: auto;
}

.small {
  height: 2.125rem;
  padding: 0 0.25rem;
  font-size: var(--small);
  white-space: nowrap;
}

.line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.line .small,
.turns .small {
  padding: 0 0.75rem;
}

.check {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  margin-inline-start: auto;
}

.shapes {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 2px;
}

.shape {
  display: grid;
  place-items: center;
  height: 5.5rem;
  padding: 0.375rem;
}

.shape :deep(svg) {
  height: 100%;
}

.turns {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
}

.none {
  grid-column: 1 / -1;
  color: var(--text-dim);
}
</style>
