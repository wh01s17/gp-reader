<script setup lang="ts">
import { useSession } from '../../app/session';
import { tuningLabel } from '../../domain/pitch';
import type { TrackView } from '../../domain/types';
import VolumeSlider from '../../ui/VolumeSlider.vue';

const session = useSession();
const { store } = session;

const details = (track: TrackView) =>
  tuningLabel(track.tuning) + (track.capo ? `, cejilla ${track.capo}` : '');
const sharedWith = (track: TrackView) =>
  track.sharesChannelWith.map((index) => store.tracks[index]?.name).join(', ');
</script>

<template>
  <nav class="tracks" aria-label="Pistas">
    <ul class="list">
      <li
        v-for="track in store.tracks"
        :key="track.index"
        class="track"
        :class="{ active: track.index === store.track }"
      >
        <button
          type="button"
          class="select"
          :aria-current="track.index === store.track ? 'true' : undefined"
          @click="session.selectTrack(track.index)"
        >
          <span class="name">{{ track.name }}</span>
          <span v-if="track.tuning.length" class="details">{{ details(track) }}</span>
        </button>
        <button
          type="button"
          class="mix"
          :aria-pressed="store.mixes[track.index]?.solo"
          :aria-label="`Solo: ${track.name}`"
          title="Oír solo esta pista (S)"
          @click="session.toggleMix(track.index, 'solo')"
        >
          S
        </button>
        <button
          type="button"
          class="mix mute"
          :aria-pressed="store.mixes[track.index]?.mute"
          :aria-label="`Silenciar: ${track.name}`"
          title="Silenciar esta pista (M)"
          @click="session.toggleMix(track.index, 'mute')"
        >
          M
        </button>
        <VolumeSlider
          class="volume"
          :label="`Volumen: ${track.name}`"
          :value="store.mixes[track.index]?.volume ?? 1"
          @change="session.setTrackVolume(track.index, $event)"
        />
        <p v-if="track.sharesChannelWith.length" class="shared">Suena junto con {{ sharedWith(track) }}</p>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
.tracks {
  overflow: auto;
}

.list {
  padding: 0 0.5rem;
  list-style: none;
}

.track {
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: 0 0.25rem;
  padding: 0.25rem 0.5rem 0.25rem 0;
  border-radius: 8px;
}

.active {
  background: var(--surface);
}

.select {
  display: grid;
  align-content: center;
  min-width: 0;
  height: 2.75rem;
  padding: 0 0.5rem;
  background: none;
  text-align: left;
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.active .name {
  font-weight: 700;
}

.details,
.shared {
  color: var(--text-dim);
  font-size: var(--small);
}

.shared {
  grid-column: 1 / -1;
  padding: 0 0.5rem 0.5rem;
}

.volume {
  grid-column: 1 / -1;
  width: auto;
  margin-left: 0.5rem;
}

.mix {
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  font-weight: 700;
}

.active .mix:not([aria-pressed="true"]) {
  background: var(--surface-hover);
}

.mute[aria-pressed="true"] {
  background: var(--danger);
}
</style>
