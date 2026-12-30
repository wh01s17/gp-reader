<script setup lang="ts">
import { useSession } from '../../app/session';
import { tuningLabel } from '../../domain/pitch';
import type { TrackView } from '../../domain/types';
import MiniSlider from '../../ui/MiniSlider.vue';

const session = useSession();
const { store } = session;

/** La afinación dice más que el instrumento; sin cuerdas, el instrumento. */
const details = (track: TrackView) => {
  if (!track.tuning.length) return track.instrument;
  return (
    tuningLabel(track.tuning, store.latinNames) + (track.capo ? `, cejilla ${track.capo}` : '')
  );
};
const isShown = (track: TrackView) => store.shown.includes(track.index);
const balanceOf = (track: TrackView) => store.mixes[track.index]?.balance ?? track.balance;

function balanceText(balance: number): string {
  const side = Math.round((balance - 0.5) * 200);
  if (side === 0) return 'centro';
  return `${Math.abs(side)} % a la ${side < 0 ? 'izquierda' : 'derecha'}`;
}
/** Cerca del centro se queda en el centro: con el ratón cuesta acertarle. */
const snapToCenter = (balance: number) => (Math.abs(balance - 0.5) < 0.05 ? 0.5 : balance);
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
          class="eye"
          :aria-pressed="isShown(track)"
          :aria-label="`Ver en la hoja: ${track.name}`"
          :title="isShown(track) ? 'Quitar de la hoja' : 'Agregar a la hoja'"
          :disabled="isShown(track) && store.shown.length === 1"
          @click="session.toggleShown(track.index)"
        >
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
            <circle v-if="isShown(track)" cx="12" cy="12" r="3" />
            <path v-else d="M4 20 20 4" />
          </svg>
        </button>
        <button
          type="button"
          class="select"
          :title="`${track.name}: ${track.instrument}`"
          :aria-current="track.index === store.track ? 'true' : undefined"
          @click="session.selectTrack(track.index)"
        >
          <span class="name">{{ track.name }}</span>
          <span class="details">{{ details(track) }}</span>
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
        <MiniSlider
          class="volume"
          :label="`Volumen: ${track.name}`"
          :value="store.mixes[track.index]?.volume ?? 1"
          :text="`${Math.round((store.mixes[track.index]?.volume ?? 1) * 100)} %`"
          @change="session.setTrackVolume(track.index, $event)"
          @reset="session.setTrackVolume(track.index, 1)"
        />
        <MiniSlider
          class="balance"
          :label="`Paneo: ${track.name}`"
          :value="balanceOf(track)"
          :text="balanceText(balanceOf(track))"
          :origin="0.5"
          @change="session.setTrackBalance(track.index, snapToCenter($event))"
          @reset="session.setTrackBalance(track.index, null)"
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
  grid-template-columns: 2.25rem minmax(0, 1fr) 2.25rem 2.25rem;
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
  padding: 0 0.5rem 0 0.25rem;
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

.details {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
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

.eye {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  background: none;
  color: var(--line);
}

.eye[aria-pressed="true"] {
  background: none;
  color: var(--text);
}

.icon {
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.volume {
  grid-column: 1 / 3;
  width: auto;
  margin-inline: 0.5rem;
}

.balance {
  grid-column: 3 / 5;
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
  color: var(--on-danger);
}
</style>
