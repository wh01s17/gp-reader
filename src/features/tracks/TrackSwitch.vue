<script setup lang="ts">
import { computed, watch } from 'vue';
import { useSession } from '../../app/session';

/** Solo en un teléfono: la pista activa a mano, y la lista completa a un toque. */
const open = defineModel<boolean>('open', { required: true });
const session = useSession();
const { store } = session;
const track = computed(() => store.tracks[store.track]);
const mix = computed(() => store.mixes[store.track]);

// Elegida la pista o la vista, lo que sigue es verla.
watch(
  () => [store.track, store.orchestra],
  () => {
    open.value = false;
  },
);
</script>

<template>
  <div v-if="track" class="switch" role="group" aria-label="Pista activa">
    <button type="button" class="current" :aria-expanded="open" aria-controls="mixer" :aria-label="`Pistas y sonido: ${track.name}`" @click="open = !open">
      <span class="label">{{ track.name }}</span>
      <svg class="arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="m2.5 4.5 3.5 3.5 3.5-3.5" /></svg>
    </button>
    <button type="button" class="mix" :aria-pressed="mix?.solo" aria-label="Solo: pista activa" title="Oír solo esta pista" @click="session.toggleMix(track.index, 'solo')">S</button>
    <button type="button" class="mix mute" :aria-pressed="mix?.mute" aria-label="Silenciar: pista activa" title="Silenciar esta pista" @click="session.toggleMix(track.index, 'mute')">M</button>
  </div>
</template>

<style scoped>
.switch {
  display: none;
}

/* Teléfono */
@media (max-width: 760px), (max-height: 430px) {
  .switch {
    display: flex;
    flex: 1 1 11rem;
    gap: 0.25rem;
    min-width: 0;
  }
}

.current {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  min-width: 0;
  font-weight: 700;
}

.label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.arrow {
  flex: none;
  width: 0.875rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.current[aria-expanded="true"] .arrow {
  rotate: 180deg;
}

.mix {
  flex: none;
  width: var(--control);
  padding: 0;
  font-weight: 700;
}

.mute[aria-pressed="true"] {
  background: var(--danger);
  color: var(--on-danger);
}
</style>
