<script setup lang="ts">
import { useSession } from '../../app/session';
import MiniSlider from '../../ui/MiniSlider.vue';
import TransposeStepper from './TransposeStepper.vue';

const session = useSession();
const { store } = session;
const percent = (value: number) => `${Math.round(value * 100)} %`;
</script>

<template>
  <section class="sound" aria-label="Sonido">
    <div class="toggles">
      <button type="button" :aria-pressed="store.metronome" title="Metrónomo (N)" @click="session.setPreferences({ metronome: !store.metronome })">
        Metrónomo
      </button>
      <button type="button" :aria-pressed="store.countIn" title="Un compás de cuenta antes de empezar (C)" @click="session.setPreferences({ countIn: !store.countIn })">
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
  display: grid;
  gap: 0.25rem;
  flex: none;
  margin: 0.5rem 1rem 0;
  padding: 0.75rem 0;
  border-top: 1px solid var(--surface-hover);
}

.toggles {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
  margin-bottom: 0.25rem;
}

.row {
  display: grid;
  grid-template-columns: 3.5rem 1fr;
  align-items: center;
  color: var(--text-dim);
  font-size: var(--small);
}
.tone {
  --control: 2rem;
  color: var(--text);
}

.tone > :first-child {
  color: var(--text-dim);
}

.tone > :last-child {
  justify-content: end;
}
</style>
