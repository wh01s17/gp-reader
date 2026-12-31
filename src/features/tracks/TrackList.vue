<script setup lang="ts">
import { useSession } from '../../app/session';
import { instrumentIcon, instrumentName } from '../../domain/instruments';
import { tuningLabel } from '../../domain/pitch';
import { transposeText } from '../../domain/transpose';
import type { TrackView } from '../../domain/types';
import MiniSlider from '../../ui/MiniSlider.vue';
import PopMenu from '../../ui/PopMenu.vue';
import InstrumentIcon from './InstrumentIcon.vue';
import InstrumentList from './InstrumentList.vue';
import TuningPanel from './TuningPanel.vue';

const session = useSession();
const { store } = session;

const isDrums = (track: TrackView) => track.kind === 'percussion';
const programOf = (track: TrackView) => store.mixes[track.index]?.program ?? track.program;
const instrumentOf = (track: TrackView) =>
  isDrums(track) ? 'Batería' : instrumentName(programOf(track));
const tuningOf = (track: TrackView) => tuningLabel(track.tuning, store.latinNames);
const instrumentLabel = (track: TrackView) =>
  `Instrumento de ${track.name}: ${instrumentOf(track)}`;
/** Una pista sin cuerdas no se afina, pero sí se transpone. */
const pitchLabel = (track: TrackView) => {
  const shift = session.transposeOf(track.index);
  const tone = shift ? `tono ${transposeText(shift)}` : '';
  return track.tuning.length
    ? `Afinación de ${track.name}: ${[tuningOf(track), tone].filter(Boolean).join(', ')}`
    : `Tono de ${track.name}: ${transposeText(shift)}`;
};
const iconOf = (track: TrackView) => (isDrums(track) ? 'drum' : instrumentIcon(programOf(track)));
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
          :title="track.name"
          :aria-current="track.index === store.track ? 'true' : undefined"
          @click="session.selectTrack(track.index)"
        >
          {{ track.name }}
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
        <!-- El banco de sonidos trae una sola batería: no hay otra que elegir. -->
        <p v-if="isDrums(track)" class="instrument fixed">
          <InstrumentIcon :name="iconOf(track)" />
          <span class="which">{{ instrumentOf(track) }}</span>
        </p>
        <div v-else class="sound">
          <div class="pick">
            <PopMenu text aside :label="instrumentLabel(track)" title="Cambiar el instrumento">
              <template #icon>
                <span class="instrument">
                  <InstrumentIcon :name="iconOf(track)" />
                  <span class="line">
                    <span class="which" :class="{ changed: store.mixes[track.index]?.program !== null }">{{ instrumentOf(track) }}</span>
                    <svg class="arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="m4.5 2.5 3.5 3.5-3.5 3.5" /></svg>
                  </span>
                </span>
              </template>
              <template #default="{ open }">
                <InstrumentList v-if="open" :program="store.mixes[track.index]?.program ?? null" :original="track.program" @pick="session.setTrackProgram(track.index, $event)" />
              </template>
            </PopMenu>
          </div>
          <div class="pitch">
            <PopMenu text aside :label="pitchLabel(track)" :title="track.tuning.length ? 'Cambiar la afinación y el tono' : 'Cambiar el tono'">
              <template #icon>
                <span class="tuning" :class="{ changed: store.mixes[track.index]?.tuning }">{{ tuningOf(track) || 'Tono' }}</span>
                <span v-if="session.transposeOf(track.index)" class="shift">{{ transposeText(session.transposeOf(track.index)) }}</span>
              </template>
              <template #default="{ open }">
                <TuningPanel v-if="open" :track="track" />
              </template>
            </PopMenu>
          </div>
        </div>
        <svg class="icon speaker" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
        </svg>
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
        <p v-if="track.capo" class="shared">Cejilla en el traste {{ track.capo }}</p>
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
  --mix-size: 1.75rem;
  display: grid;
  grid-template-columns: 2.25rem minmax(0, 1fr) repeat(2, var(--mix-size));
  align-items: center;
  gap: 0 0.25rem;
  padding: 0.375rem 0.5rem 0.375rem 0;
  border-radius: 8px;
}

.active {
  background: var(--surface);
}

.select {
  min-width: 0;
  height: 2.25rem;
  padding: 0 0.25rem;
  overflow: hidden;
  background: none;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.active .select {
  font-weight: 700;
}

.sound {
  display: flex;
  grid-column: 1 / -1;
  /* Con Do Re Mi la afinación puede no caber al lado: baja entera, sin cortar el instrumento. */
  flex-wrap: wrap;
  min-width: 0;
}

.pick {
  flex: 1 1 auto;
  min-width: 0;
}

.pitch {
  flex: none;
  margin-left: auto;
}

/* A la izquierda, una sola columna de iconos: ver, instrumento y volumen. */
.instrument {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: 2.25rem minmax(0, 1fr);
  flex: 1;
  align-items: center;
  min-width: 0;
  color: var(--text-dim);
  font-size: var(--small);
  text-align: left;
}

.instrument > :first-child {
  justify-self: center;
}

.fixed {
  height: 2rem;
}

.fixed .which {
  padding-left: 0.5rem;
}

.line {
  display: flex;
  align-items: center;
  padding-left: 0.5rem;
}

.changed {
  color: var(--text);
}

.arrow {
  width: 0.75rem;
  margin-inline: 0.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.tuning {
  padding: 0 0.25rem;
  color: var(--text-dim);
  font-size: var(--small);
}

.tuning.changed {
  color: var(--text);
  font-weight: 700;
}

.shift {
  padding-right: 0.25rem;
  font-size: var(--small);
  color: var(--text);
  font-weight: 700;
}

.shared {
  grid-column: 2 / -1;
  padding: 0 0.25rem 0.25rem;
  color: var(--text-dim);
  font-size: var(--small);
}

.speaker {
  justify-self: center;
  color: var(--text-dim);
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
  width: auto;
  margin-inline: 0.25rem 0.5rem;
}

.balance {
  grid-column: 3 / 5;
}

.mix {
  width: var(--mix-size);
  height: var(--mix-size);
  padding: 0;
  font-size: var(--small);
  font-weight: 700;
}

@media (pointer: coarse), (max-width: 760px), (max-height: 430px) {
  .track {
    --mix-size: 2.25rem;
  }

  .mix {
    font-size: 1rem;
  }
}

.active .mix:not([aria-pressed="true"]) {
  background: var(--surface-hover);
}

.mute[aria-pressed="true"] {
  background: var(--danger);
  color: var(--on-danger);
}
</style>
