<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import { MAX_ZOOM, MIN_ZOOM, stepZoom, toggleNotation } from '../../domain/view';
import InstrumentOptions from '../instruments/InstrumentOptions.vue';

const session = useSession();
const { store } = session;
// Sin cuerdas no hay tablatura: esas pistas siempre van en partitura.
const stringed = computed(() => store.shown.some((i) => store.tracks[i]?.kind === 'stringed'));
const zoom = computed(() => Math.round(store.zoom * 100));

const toggle = (part: 'tab' | 'score') =>
  session.setPreferences({ notation: toggleNotation(store.notation, part) });
const changeZoom = (direction: 1 | -1) =>
  session.setPreferences({ zoom: stepZoom(store.zoom, direction) });
</script>

<template>
  <div class="view">
    <div class="group" role="group" aria-label="Instrumentos">
      <button type="button" :aria-pressed="store.neck" title="Mostrar el mástil (F)" @click="session.setPreferences({ neck: !store.neck })">
        Mástil
      </button>
      <button type="button" :aria-pressed="store.keyboard" title="Mostrar el teclado (K)" @click="session.setPreferences({ keyboard: !store.keyboard })">
        Teclado
      </button>
      <InstrumentOptions />
    </div>
    <div class="group" role="group" aria-label="Notación">
      <button type="button" :disabled="!stringed" :aria-pressed="stringed && store.notation !== 'score'" @click="toggle('tab')">
        Tablatura
      </button>
      <button type="button" :disabled="!stringed" :aria-pressed="!stringed || store.notation !== 'tab'" @click="toggle('score')">
        Partitura
      </button>
    </div>
    <button type="button" class="step" :aria-pressed="store.singleLine" aria-label="Todo en una línea" title="Todo en una línea" @click="session.setPreferences({ singleLine: !store.singleLine })">
      <svg class="sign" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 10h16M5.5 6.5 2 10l3.5 3.5M14.5 6.5 18 10l-3.5 3.5" /></svg>
    </button>
    <div class="group" role="group" aria-label="Tamaño de la hoja">
      <button type="button" class="step" aria-label="Achicar la hoja" title="Achicar la hoja" :disabled="store.zoom <= MIN_ZOOM" @click="changeZoom(-1)">
        <svg class="sign" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /></svg>
      </button>
      <button type="button" class="zoom" :aria-label="`Tamaño ${zoom} %, volver a 100 %`" title="Volver a 100 %" @click="session.setPreferences({ zoom: 1 })">
        {{ zoom }} %
      </button>
      <button type="button" class="step" aria-label="Agrandar la hoja" title="Agrandar la hoja" :disabled="store.zoom >= MAX_ZOOM" @click="changeZoom(1)">
        <svg class="sign" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4v12" /></svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.view {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.5rem;
}

.group {
  display: flex;
  gap: 0.25rem;
}

.step {
  display: grid;
  place-items: center;
  width: var(--control);
  padding: 0;
}

.sign {
  width: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.25;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.zoom {
  width: 4rem;
  padding: 0;
  background: none;
  font-variant-numeric: tabular-nums;
}
</style>
