<script setup lang="ts">
import { useSession } from '../../app/session';
import type { TrackView } from '../../domain/types';

const session = useSession();
const { store } = session;

const describe = (track: TrackView) => {
  if (track.kind === 'percussion') return 'Percusión';
  if (track.kind === 'pitched') return 'Partitura';
  return `${track.tuning.length} cuerdas${track.capo ? `, cejilla ${track.capo}` : ''}`;
};

const sharedWith = (track: TrackView) =>
  track.sharesChannelWith.map((index) => store.tracks[index]?.name).join(', ');
</script>

<template>
  <nav aria-label="Pistas">
    <ul>
      <li v-for="track in store.tracks" :key="track.index" :class="{ active: track.index === store.track }">
        <button
          type="button"
          class="name"
          :aria-current="track.index === store.track ? 'true' : undefined"
          @click="session.selectTrack(track.index)"
        >
          <span>{{ track.name }}</span>
          <small>{{ describe(track) }}</small>
        </button>
        <button
          type="button"
          class="mix solo"
          :aria-pressed="store.mixes[track.index]?.solo"
          :aria-label="`Solo: ${track.name}`"
          title="Solo (S)"
          @click="session.toggleMix(track.index, 'solo')"
        >
          S
        </button>
        <button
          type="button"
          class="mix mute"
          :aria-pressed="store.mixes[track.index]?.mute"
          :aria-label="`Silenciar: ${track.name}`"
          title="Silenciar (M)"
          @click="session.toggleMix(track.index, 'mute')"
        >
          M
        </button>
        <p v-if="track.sharesChannelWith.length">Suena junto con {{ sharedWith(track) }}</p>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
nav {
  flex: 0 0 15rem;
  overflow: auto;
  background: var(--panel);
  border-right: 1px solid var(--line);
}

ul {
  margin: 0;
  padding: 0.5rem;
  list-style: none;
}

li {
  display: grid;
  grid-template-columns: 1fr auto auto;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem;
  border-radius: var(--radius);
}

.active {
  background: var(--raised);
}

.name {
  display: grid;
  min-width: 0;
  min-height: 2.75rem;
  padding: 0.25rem 0.5rem;
  border-color: transparent;
  background: none;
  text-align: left;
  align-content: center;
}

.name span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.active .name span {
  font-weight: 650;
}

small,
li p {
  color: var(--muted);
  font-size: 0.8rem;
}

li p {
  grid-column: 1 / -1;
  margin: 0;
  padding: 0 0.5rem 0.25rem;
}

.mix {
  width: 2rem;
  min-height: 2rem;
  padding: 0;
  font-weight: 650;
}

.solo[aria-pressed="true"] {
  border-color: var(--speed);
  background: var(--speed);
  color: var(--on-accent);
}

.mute[aria-pressed="true"] {
  border-color: var(--danger);
  background: var(--danger);
  color: var(--on-accent);
}

@media (max-width: 760px) {
  nav {
    flex: none;
    max-height: 9rem;
    border-right: 0;
    border-bottom: 1px solid var(--line);
  }
}
</style>
