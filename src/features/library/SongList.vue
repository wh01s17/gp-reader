<script setup lang="ts">
import { computed, onMounted } from 'vue';
import { useSession } from '../../app/session';
import { readSongSettings } from '../../storage/songSettings';
import { useLibraryStore } from '../../store/library';

defineProps<{
  /** En tarjetas, para el inicio: las seis últimas, o todas. */ cards?: boolean;
  all?: boolean;
}>();
const emit = defineEmits<{ opened: [] }>();
const session = useSession();
const { store } = session;
const library = useLibraryStore();

const songs = computed(() =>
  library.songs.map((song) => ({ ...song, speed: readSongSettings(song.id).speed ?? 1 })),
);

function open(id: string) {
  emit('opened');
  if (id !== store.songId) session.openSaved(id);
}

onMounted(() => {
  library.forgetRemoved();
  library.load();
});
</script>

<template>
  <div v-if="songs.length || library.lastRemoved">
    <p v-if="library.lastRemoved" class="removed" role="status">
      <span class="name">Quitaste {{ library.lastRemoved.title }}.</span>
      <button type="button" @click="library.undoRemove()">Deshacer</button>
    </p>
    <ul class="songs" :class="{ cards, all }" aria-label="Canciones recientes">
      <li v-for="song in songs" :key="song.id" class="song">
        <button type="button" class="select" :aria-current="song.id === store.songId || undefined" :disabled="store.loading" @click="open(song.id)">
          <span class="name title">{{ song.title }}</span>
          <span v-if="song.speed !== 1" class="speed">{{ Math.round(song.speed * 100) }} %</span>
          <span v-if="song.artist" class="name artist">{{ song.artist }}</span>
        </button>
        <button type="button" class="remove" :aria-label="`Quitar: ${song.title}`" title="Quitar de recientes" @click="library.remove(song.id)">
          <svg class="icon" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.songs {
  display: grid;
  gap: 2px;
  list-style: none;
}

.cards {
  grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
  gap: 0.5rem;
}

.cards .song {
  border-radius: var(--radius);
  background: var(--surface);
}

@media not (pointer: coarse) {
  .cards:not(.all) .song:nth-child(n + 7) {
    display: none;
  }
}

/* Con el dedo es una fila que se desliza. La última se ve cortada: así se nota que sigue. */
@media (pointer: coarse) {
  .cards {
    display: flex;
    overflow: auto hidden;
    scrollbar-width: none;
  }

  .cards .song {
    flex: 0 0 14rem;
  }
}

.song {
  display: flex;
  align-items: stretch;
  min-width: 0;
}

.select {
  display: grid;
  flex: 1;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: baseline;
  align-content: center;
  column-gap: 0.75rem;
  min-width: 0;
  height: auto;
  min-height: 3.25rem;
  background: none;
  text-align: left;
}

.select[aria-current] {
  background: var(--surface);
}

.name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.title {
  font-weight: 700;
}

.speed {
  color: var(--speed);
  font-size: var(--small);
}

.artist {
  grid-column: 1;
  color: var(--text-dim);
  font-size: var(--small);
}

.remove {
  display: grid;
  place-items: center;
  width: var(--control);
  height: auto;
  padding: 0;
  background: none;
  color: var(--text-dim);
}

.icon {
  width: 1.125rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
}

.removed {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding-left: 0.75rem;
  margin-bottom: 0.5rem;
}
</style>
