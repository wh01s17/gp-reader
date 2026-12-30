<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';
import { effectiveBpm, MAX_SPEED, MIN_SPEED } from '../../domain/speed';
import NumberField from '../../ui/NumberField.vue';

const session = useSession();
const { store } = session;
const time = useTemplateRef<HTMLSpanElement>('time');

const percent = (value: number) => Math.round(value * 100);
const bpm = computed(() => effectiveBpm(store.tempo, store.speed));
const barCount = computed(() => store.info?.barCount ?? 1);
const loopStart = computed(() => (store.loop?.start ?? store.bar) + 1);
const loopEnd = computed(() => (store.loop?.end ?? store.bar) + 1);

const clock = (ms: number) => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

let stop = () => {};
onMounted(() => {
  stop = session.onPosition(({ tick, timeMs, endMs }) => {
    if (!time.value) return;
    time.value.textContent = `${clock(timeMs)} / ${clock(endMs)}`;
    time.value.dataset.tick = String(tick);
  });
});
onBeforeUnmount(() => stop());
</script>

<template>
  <footer aria-label="Controles de práctica">
    <div class="group" role="group" aria-label="Reproducción">
      <button type="button" class="icon" aria-label="Volver al inicio" title="Volver al inicio (Inicio)" @click="session.toStart()">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4h2.5v12H4zM16 4v12l-8.5-6z" /></svg>
      </button>
      <button
        type="button"
        class="icon play"
        :aria-label="store.playing ? 'Pausar' : 'Reproducir'"
        title="Reproducir o pausar (Espacio)"
        :disabled="!store.ready"
        @click="session.togglePlay()"
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path v-if="store.playing" d="M5 4h3.5v12H5zM11.5 4H15v12h-3.5z" />
          <path v-else d="M6 3.5v13l10.5-6.5z" />
        </svg>
      </button>
    </div>

    <div class="group speed" role="group" aria-label="Velocidad">
      <button type="button" class="step" aria-label="Bajar velocidad 5 %" title="Más lento (-)" @click="session.nudgeSpeed(-1)">−</button>
      <label class="percent">
        <NumberField
          label="Velocidad en porcentaje"
          :value="percent(store.speed)"
          :min="percent(MIN_SPEED)"
          :max="percent(MAX_SPEED)"
          @commit="session.setSpeed($event / 100)"
        />
        <span aria-hidden="true">%</span>
      </label>
      <button type="button" class="step" aria-label="Subir velocidad 5 %" title="Más rápido (+)" @click="session.nudgeSpeed(1)">+</button>
      <button type="button" title="Velocidad original (0)" :disabled="store.speed === 1" @click="session.setSpeed(1)">100 %</button>
      <output class="bpm" aria-label="Tempo resultante">{{ bpm }} BPM</output>
    </div>

    <div class="group" role="group" aria-label="Bucle">
      <button type="button" class="toggle loop" :aria-pressed="store.loopOn" title="Repetir compases (L)" @click="session.toggleLoop()">Bucle</button>
      <NumberField label="Primer compás del bucle" :value="loopStart" :min="1" :max="barCount" @commit="session.setLoop($event - 1, Math.max($event, loopEnd) - 1)" />
      <span>a</span>
      <NumberField label="Último compás del bucle" :value="loopEnd" :min="1" :max="barCount" @commit="session.setLoop(Math.min($event, loopStart) - 1, $event - 1)" />
    </div>

    <div class="group" role="group" aria-label="Entrenador de velocidad">
      <button type="button" class="toggle trainer" :aria-pressed="store.trainerOn" title="Subir la velocidad sola (Mayús+L)" @click="session.toggleTrainer()">Entrenador</button>
      <NumberField label="Velocidad inicial del entrenador" :value="percent(store.trainer.from)" :min="25" :max="200" @commit="session.setTrainer({ from: $event / 100 })" />
      <span>a</span>
      <NumberField label="Velocidad final del entrenador" :value="percent(store.trainer.to)" :min="25" :max="200" @commit="session.setTrainer({ to: $event / 100 })" />
      <span>%, +</span>
      <NumberField label="Aumento por subida, en porcentaje" :value="percent(store.trainer.step)" :min="1" :max="50" @commit="session.setTrainer({ step: $event / 100 })" />
      <span>cada</span>
      <NumberField label="Vueltas por subida" :value="store.trainer.lapsPerStep" :min="1" :max="99" @commit="session.setTrainer({ lapsPerStep: $event })" />
      <span>{{ store.trainer.lapsPerStep === 1 ? 'vuelta' : 'vueltas' }}</span>
    </div>

    <p class="position">
      <span>Compás {{ store.bar + 1 }} de {{ barCount }}</span>
      <span ref="time" data-testid="time">0:00</span>
    </p>
  </footer>
</template>

<style scoped>
footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.6rem 1.75rem;
  padding: 0.75rem 1rem;
  background: var(--panel);
  border-top: 1px solid var(--line);
}

.group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.icon {
  display: grid;
  place-items: center;
  width: 2.75rem;
  min-height: 2.75rem;
  padding: 0;
}

.icon svg {
  width: 1.25rem;
  fill: currentColor;
}

.play {
  width: 3.5rem;
  min-height: 3.5rem;
  border-radius: 50%;
  border-color: var(--text);
  background: var(--text);
  color: var(--ground);
}

.play:hover:not(:disabled) {
  background: #fff;
}

.step {
  width: 2.75rem;
  min-height: 2.75rem;
  padding: 0;
  border-color: var(--speed);
  color: var(--speed);
  font-size: 1.5rem;
  line-height: 1;
}

.percent {
  display: flex;
  align-items: baseline;
  color: var(--speed);
  font-size: 1.75rem;
  font-weight: 700;
}

.percent :deep(input) {
  width: 3.2ch;
  min-height: 2.75rem;
  padding: 0;
  border-color: transparent;
  background: none;
  text-align: center;
}

.percent :deep(input:hover) {
  border-color: var(--control-line);
}

.bpm {
  min-width: 5rem;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}

.toggle {
  font-weight: 650;
}

.loop[aria-pressed="true"] {
  border-color: var(--loop);
  background: var(--loop);
  color: var(--on-accent);
}

.trainer[aria-pressed="true"] {
  border-color: var(--speed);
  background: var(--speed);
  color: var(--on-accent);
}

.group > span {
  color: var(--muted);
}

.position {
  display: flex;
  gap: 1rem;
  margin: 0 0 0 auto;
  color: var(--muted);
  font-variant-numeric: tabular-nums;
}
</style>
