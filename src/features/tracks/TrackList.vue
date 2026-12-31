<script setup lang="ts">
import { useSession } from '../../app/session';
import { instrumentName } from '../../domain/instruments';
import { tuningLabel } from '../../domain/pitch';
import { transposeText } from '../../domain/transpose';
import type { TrackView } from '../../domain/types';
import MiniSlider from '../../ui/MiniSlider.vue';
import PopMenu from '../../ui/PopMenu.vue';
import { onPhone } from '../../ui/phone';
import OrchestraButton from '../view/OrchestraButton.vue';
import AddInstrument from './AddInstrument.vue';
import InstrumentList from './InstrumentList.vue';
import TrackSetup from './TrackSetup.vue';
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
const pitchText = (track: TrackView) => {
  const shift = session.transposeOf(track.index);
  const tuning = tuningOf(track);
  return shift || !tuning ? `${tuning} ${transposeText(shift)}`.trim() : tuning;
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
    <OrchestraButton v-if="onPhone()" class="together" />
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
        <MiniSlider
          :label="`Volumen: ${track.name}`"
          :value="store.mixes[track.index]?.volume ?? 1"
          :text="`${Math.round((store.mixes[track.index]?.volume ?? 1) * 100)} %`"
          @change="session.setTrackVolume(track.index, $event)"
          @reset="session.setTrackVolume(track.index, 1)"
        />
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
        <!-- Lo que se ajusta de vez en cuando, solo en la pista elegida. -->
        <div v-if="track.index === store.track" class="details">
          <!-- El banco de sonidos trae una sola batería: no hay otra que elegir. -->
          <template v-if="!isDrums(track)">
            <span class="name" aria-hidden="true">Sonido</span>
            <div class="field">
              <PopMenu text aside :label="instrumentLabel(track)" title="Cambiar el instrumento">
                <template #icon>
                  <span class="value" :class="{ changed: store.mixes[track.index]?.program !== null }">{{ instrumentOf(track) }}</span>
                  <svg class="arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="m4.5 2.5 3.5 3.5-3.5 3.5" /></svg>
                </template>
                <template #default="{ open }">
                  <InstrumentList v-if="open" :program="store.mixes[track.index]?.program ?? null" :original="track.program" @pick="session.setTrackProgram(track.index, $event)" />
                </template>
              </PopMenu>
            </div>
            <span class="name" aria-hidden="true">{{ track.tuning.length ? 'Afinación' : 'Tono' }}</span>
            <div class="field">
              <PopMenu text aside :label="pitchLabel(track)" :title="track.tuning.length ? 'Cambiar la afinación y el tono' : 'Cambiar el tono'">
                <template #icon>
                  <span class="value" :class="{ changed: store.mixes[track.index]?.tuning || session.transposeOf(track.index) }">{{ pitchText(track) }}</span>
                  <svg class="arrow" viewBox="0 0 12 12" aria-hidden="true"><path d="m4.5 2.5 3.5 3.5-3.5 3.5" /></svg>
                </template>
                <template #default="{ open }">
                  <TuningPanel v-if="open" :track="track" />
                </template>
              </PopMenu>
            </div>
          </template>
          <span class="name" aria-hidden="true">Paneo</span>
          <MiniSlider
            :label="`Paneo: ${track.name}`"
            :value="balanceOf(track)"
            :text="balanceText(balanceOf(track))"
            :origin="0.5"
            @change="session.setTrackBalance(track.index, snapToCenter($event))"
            @reset="session.setTrackBalance(track.index, null)"
          />
          <div v-if="store.editing" class="arrange" role="group" :aria-label="`Lugar de ${track.name}`">
            <button type="button" :disabled="track.index === 0" :aria-label="`Subir ${track.name}`" title="Más arriba en la partitura" @click="session.edit((e) => e.tracks.move(-1))">
              <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" /></svg>
            </button>
            <button type="button" :disabled="track.index === store.tracks.length - 1" :aria-label="`Bajar ${track.name}`" title="Más abajo en la partitura" @click="session.edit((e) => e.tracks.move(1))">
              <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6" /></svg>
            </button>
            <PopMenu solid aside label="Ajustar instrumento" title="Nombre, instrumento, afinación y cejilla de la canción">
              <template #icon>
                <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19zM13.5 7.5l3 3" /></svg>
                Ajustar
              </template>
              <template #default="{ open }">
                <TrackSetup v-if="open" :track="track" />
              </template>
            </PopMenu>
            <button type="button" class="remove" :disabled="store.tracks.length < 2" :aria-label="`Quitar ${track.name}`" title="Quitar el instrumento con su música. Se puede deshacer" @click="session.edit((e) => e.tracks.remove())">
              <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" /></svg>
              Quitar
            </button>
          </div>
          <p v-if="track.capo" class="note">Cejilla en el traste {{ track.capo }}</p>
          <p v-if="track.sharesChannelWith.length" class="note">Suena junto con {{ sharedWith(track) }}</p>
        </div>
      </li>
    </ul>
    <div v-if="store.songId" class="add">
      <PopMenu text aside label="Agregar instrumento" title="Suma un instrumento vacío a la canción, para escribirlo">
        <template #icon>
          <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          Agregar instrumento
        </template>
        <template #default="{ open, close }">
          <AddInstrument v-if="open" @pick="close(), session.addInstrument($event)" />
        </template>
      </PopMenu>
    </div>
  </nav>
</template>

<style scoped>
.tracks {
  overflow: auto;
}

.together {
  width: calc(100% - 1rem);
  margin: 0 0.5rem 0.5rem;
}

.list {
  display: grid;
  gap: 2px;
  padding: 0 0.5rem;
  list-style: none;
}

.track {
  --mix-size: 1.625rem;
  display: grid;
  grid-template-columns: 2rem minmax(0, 1fr) 3.25rem repeat(2, var(--mix-size));
  align-items: center;
  gap: 0 0.25rem;
  padding: 0.125rem 0.375rem 0.125rem 0;
  border-radius: var(--radius);
}

.active {
  background: var(--surface);
}

.select {
  min-width: 0;
  height: 2rem;
  padding: 0 0.25rem 0 0;
  overflow: hidden;
  background: none;
  font-size: var(--small);
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.active .select {
  font-weight: 700;
}

.details {
  display: grid;
  grid-column: 2 / -1;
  grid-template-columns: 4.25rem minmax(0, 1fr);
  align-items: center;
  padding-bottom: 0.25rem;
  font-size: var(--small);
}

.arrange {
  display: flex;
  grid-column: 1 / -1;
  gap: 0.25rem;
  padding-top: 0.25rem;
}

/* El que abre un panel es de otro componente. */
.arrange button,
.arrange > :deep(.trigger) {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  height: 1.75rem;
  padding: 0 0.5rem;
  background: var(--surface-hover);
  font-size: var(--small);
}

.arrange .remove {
  margin-inline-start: auto;
}

.add {
  padding: 0.25rem 0.5rem;
}

/* Alineado con los ojos y los nombres de arriba. */
.add :deep(.trigger) {
  gap: 0.6875rem;
  padding: 0 0.4375rem;
  color: var(--text-dim);
  font-size: var(--small);
}

.name,
.note {
  color: var(--text-dim);
}

.note {
  grid-column: 1 / -1;
  padding-top: 0.25rem;
}

.field {
  min-width: 0;
}

/* El botón entero es la fila: el texto parte donde parten los controles. */
.field :deep(.trigger) {
  justify-content: space-between;
  min-height: 1.75rem;
  font-size: var(--small);
}

.value {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.changed {
  font-weight: 700;
}

.arrow {
  flex: none;
  width: 0.75rem;
  fill: none;
  stroke: var(--text-dim);
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.eye {
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  background: none;
  color: var(--line);
}

.eye[aria-pressed="true"] {
  background: none;
  color: var(--text);
}

.icon {
  width: 1.125rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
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
    grid-template-columns: 2.25rem minmax(0, 1fr) minmax(4rem, 0.6fr) repeat(2, var(--mix-size));
  }

  .select,
  .eye {
    height: 2.5rem;
  }

  .field :deep(.trigger),
  .add :deep(.trigger) {
    min-height: 2.25rem;
  }

  .arrange button,
  .arrange > :deep(.trigger) {
    height: 2.25rem;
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
