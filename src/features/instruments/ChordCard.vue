<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue';
import { useSession } from '../../app/session';
import { type Chord, type ChordShape, chordShape, identifyChord } from '../../domain/chords';
import { pitchName } from '../../domain/pitch';
import type { TrackView } from '../../domain/types';
import ChordDiagram from './ChordDiagram.vue';
import { useInstrumentView } from './useInstrumentView';

/** El acorde que suena en la pista elegida: nombre, otros nombres posibles y digitación. */
const props = defineProps<{ track: TrackView }>();
const { store } = useSession();
const view = useInstrumentView();

const nameOf = ({ root, type, bass }: Chord) => {
  const over = bass === null ? '' : `/${pitchName(bass, store.latinNames)}`;
  return `${pitchName(root, store.latinNames)}${type}${over}`;
};

interface Card {
  names: string[];
  shape: ChordShape | null;
}
const now = computed<Card | null>(() => {
  const notes = view.value.current.filter((note) => !note.isDead);
  const chords = identifyChord(notes.map((note) => note.midi));
  if (!chords.length) return null;
  const { tuning, capo } = props.track;
  return {
    names: chords.slice(0, 3).map(nameOf),
    shape: tuning.length ? chordShape(notes, tuning.length, capo) : null,
  };
});

/** Entre acorde y acorde queda el último, atenuado: si no, la tarjeta parpadearía al ritmo. */
const last = shallowRef<Card | null>(null);
watch(
  [now, () => store.playing],
  ([card, playing]) => {
    if (card || !playing) last.value = card;
  },
  { immediate: true },
);
const card = computed(() => now.value ?? last.value);
</script>

<template>
  <div class="card" :class="{ past: !now }" role="group" aria-label="Acorde">
    <template v-if="card">
      <p class="name" data-testid="chord">{{ card.names[0] }}</p>
      <p class="others">{{ card.names.length > 1 ? `o ${card.names.slice(1).join(', ')}` : '' }}</p>
      <ChordDiagram v-if="card.shape" class="shape" :shape="card.shape" :left-handed="store.leftHanded" />
    </template>
    <p v-else class="none">Sin acorde</p>
  </div>
</template>

<style scoped>
.card {
  display: flex;
  flex: 0 0 7.5rem;
  flex-direction: column;
  align-items: center;
  min-height: 0;
  overflow: hidden;
  text-align: center;
}

.past {
  opacity: 0.5;
}

.name {
  font-size: var(--large);
  font-weight: 700;
  line-height: 1.15;
}

.others,
.none {
  color: var(--text-dim);
  font-size: var(--small);
}

/* Reserva su línea: el dibujo no debe saltar de un acorde a otro. */
.others {
  max-width: 100%;
  min-height: 1.35em;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.none {
  margin: auto;
}

.shape {
  flex: 0 1 7rem;
}

/* Junto al teclado solo cabe el nombre. */
@container (height < 8rem) {
  .shape {
    display: none;
  }

  .card {
    justify-content: center;
  }
}
</style>
