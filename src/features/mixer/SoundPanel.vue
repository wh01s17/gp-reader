<script setup lang="ts">
import { useSession } from '../../app/session';
import MiniSlider from '../../ui/MiniSlider.vue';
import ClickMenu from './ClickMenu.vue';
import MetronomeIcon from './MetronomeIcon.vue';
import TransposeStepper from './TransposeStepper.vue';

const session = useSession();
const { store } = session;
const percent = (value: number) => `${Math.round(value * 100)} %`;
</script>

<template>
  <section class="sound" aria-label="Sonido">
    <div class="toggles">
      <div class="split">
        <button type="button" :aria-pressed="store.metronome" title="Metrónomo (N)" @click="session.setPreferences({ metronome: !store.metronome })">
          <MetronomeIcon />
          Metrónomo
        </button>
        <ClickMenu />
      </div>
      <button type="button" :aria-pressed="store.countIn" :disabled="store.recording !== null" :title="store.recording ? 'Con una grabación no hay cuenta: se oye su propio comienzo' : 'Un compás de cuenta antes de empezar (C)'" @click="session.setPreferences({ countIn: !store.countIn })">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h.01M8 12h.01M13 12h.01" class="dots" /><path d="M17 7l5 5-5 5z" fill="currentColor" /></svg>
        Cuenta
      </button>
    </div>
    <div class="row tone">
      <span aria-hidden="true">Tono</span>
      <TransposeStepper of="la canción" :value="store.transpose" @change="session.setTranspose($event)" />
    </div>
    <div class="row">
      <span aria-hidden="true">Canción</span>
      <MiniSlider label="Volumen de la canción, sin el metrónomo" :value="store.songVolume" :text="percent(store.songVolume)" @change="session.setPreferences({ songVolume: $event })" @reset="session.setPreferences({ songVolume: 1 })" />
    </div>
    <template v-if="store.recording">
      <div class="row">
        <span aria-hidden="true">Grabación</span>
        <MiniSlider label="Volumen de la grabación" :value="store.recordingVolume" :text="percent(store.recordingVolume)" @change="session.setPreferences({ recordingVolume: $event })" @reset="session.setPreferences({ recordingVolume: 1 })" />
      </div>
      <div class="recording">
        <button type="button" :class="{ pending: !store.recording.synced }" title="Marcar dónde empieza cada compás" @click="store.syncing = true">Sincronizar</button>
        <button type="button" title="Quitar la grabación de esta canción" @click="session.recording.remove()">Quitar</button>
      </div>
    </template>
    <div class="row">
      <span aria-hidden="true">Clic</span>
      <MiniSlider label="Volumen del metrónomo y la cuenta" :value="store.clickVolume" :text="percent(store.clickVolume)" @change="session.setPreferences({ clickVolume: $event })" />
    </div>
    <div class="row">
      <span aria-hidden="true">General</span>
      <MiniSlider label="Volumen general" :value="store.masterVolume" :text="percent(store.masterVolume)" @change="session.setPreferences({ masterVolume: $event })" />
    </div>
  </section>
</template>

<style scoped>
.sound {
  --control: 1.75rem;
  display: grid;
  gap: 0.125rem;
  flex: none;
  margin: 0.5rem 0.875rem 0;
  padding: 0.625rem 0;
  border-top: 1px solid var(--surface-hover);
  font-size: var(--small);
}

.toggles {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.375rem;
  margin-bottom: 0.25rem;
}

.toggles button {
  height: 2rem;
  font-size: var(--small);
}

.toggles > button,
.split > :first-child {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
}

.toggles svg:not(.trigger svg),
.toggles :deep(.metronome svg) {
  flex: none;
  width: 1.125rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.toggles .dots {
  stroke-width: 3.5;
}

.recording {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.375rem;
  margin: 0.125rem 0 0.25rem;
}

.recording button {
  height: 1.875rem;
  font-size: var(--small);
}

.recording .pending {
  background: var(--text);
  color: var(--on-text);
}

.split {
  display: flex;
  gap: 2px;
}

.split :deep(.trigger) {
  height: auto;
}

.split > :first-child {
  flex: 1;
  padding: 0 0.25rem;
}

.row {
  display: grid;
  grid-template-columns: 4rem minmax(0, 1fr);
  align-items: center;
  min-height: 1.625rem;
  color: var(--text-dim);
}

.tone > :last-child {
  justify-content: space-between;
  color: var(--text);
}

@media (pointer: coarse), (max-width: 760px), (max-height: 430px) {
  .sound {
    --control: 2.25rem;
  }

  .toggles button,
  .recording button {
    height: 2.5rem;
  }
}
</style>
