<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef, useTemplateRef, watch } from 'vue';
import { useSession } from '../../app/session';
import { pitchName, pitchNameWithOctave } from '../../domain/pitch';
import {
  detectPitch,
  IN_TUNE_CENTS,
  readTuner,
  SteadyPitch,
  type TunerReading,
} from '../../domain/tuner';
import AppDialog from '../../ui/AppDialog.vue';
import { listen } from './microphone';

/** Afina las cuerdas de la pista elegida con su afinación. Sin cuerdas, dice la nota que oye. */
const { store } = useSession();
const dialog = useTemplateRef<InstanceType<typeof AppDialog>>('dialog');

type Problem = 'denied' | 'missing' | 'failed';
const PROBLEMS: Record<Problem, string> = {
  denied:
    'El navegador tiene bloqueado el micrófono para este sitio. Permítelo desde el icono junto a la dirección y vuelve a intentarlo.',
  missing: 'No se encontró un micrófono. Conecta uno y vuelve a intentarlo.',
  failed: 'El micrófono dejó de responder. Revisa que otro programa no lo esté usando.',
};

const problem = shallowRef<Problem | null>(null);
const listening = shallowRef(false);
const reading = shallowRef<TunerReading | null>(null);
const chosen = shallowRef<number | null>(null);
/** Cuerdas que ya quedaron afinadas. */
const done = shallowRef<number[]>([]);

const track = computed(() => store.tracks[store.track]);
const tuning = computed(() => track.value?.tuning ?? []);
/** De la más grave a la más aguda, como se ven al mirar la guitarra. */
const strings = computed(() => tuning.value.map((midi, i) => ({ midi, i })).reverse());
const name = (midi: number) => pitchName(midi, store.latinNames);

const steady = new SteadyPitch();
/** Lecturas seguidas dentro del margen: una sola puede ser una nota que va de paso. */
const HOLD = 6;
let held = 0;
/** La nota se apaga antes de que uno alcance a leer: la lectura queda un momento. */
const KEEP_MS = 1500;
let heardAt = 0;

function onSamples(samples: Float32Array, sampleRate: number) {
  const hz = detectPitch(samples, sampleRate);
  if (hz === null) {
    held = 0;
    if (performance.now() - heardAt < KEEP_MS) return;
    steady.clear();
    reading.value = null;
    return;
  }
  heardAt = performance.now();
  const next = readTuner(steady.add(hz), tuning.value, chosen.value);
  const before = reading.value;
  held = Math.abs(next.cents) <= IN_TUNE_CENTS && before?.target === next.target ? held + 1 : 0;
  reading.value = next;
  const { string } = next;
  if (held >= HOLD && string !== null && !done.value.includes(string))
    done.value = [...done.value, string];
}

let microphone: AbortController | null = null;
function stop() {
  microphone?.abort();
  microphone = null;
  listening.value = false;
  reading.value = null;
  steady.clear();
}
async function start() {
  stop();
  problem.value = null;
  const mine = new AbortController();
  microphone = mine;
  const fail = (what: Problem) => {
    if (microphone !== mine) return;
    stop();
    problem.value = what;
  };
  try {
    await listen(mine.signal, onSamples, () => fail('failed'));
    if (microphone === mine) listening.value = true;
  } catch (cause) {
    const { name: kind } = cause as DOMException;
    if (kind === 'NotAllowedError') fail('denied');
    else fail(kind === 'NotFoundError' ? 'missing' : 'failed');
  }
}

function onClosed() {
  stop();
  store.tuner = false;
}
watch(
  () => store.tuner,
  (open) => {
    if (!open) return;
    chosen.value = null;
    done.value = [];
    dialog.value?.show();
    void start();
  },
);
onBeforeUnmount(stop);

const choose = (i: number) => {
  chosen.value = chosen.value === i ? null : i;
  held = 0;
};

const tuned = computed(() => reading.value && Math.abs(reading.value.cents) <= IN_TUNE_CENTS);
const verdict = computed(() => {
  if (!reading.value) return listening.value ? 'Toca una cuerda' : 'Esperando el micrófono';
  if (tuned.value) return 'Afinada';
  return reading.value.cents < 0 ? 'Sube' : 'Baja';
});
const distance = computed(() => {
  if (!reading.value) return '';
  const { cents } = reading.value;
  return `${cents > 0 ? '+' : cents < 0 ? '−' : ''}${Math.abs(cents)} cents`;
});
/** La escala muestra medio semitono hacia cada lado; más lejos, la aguja queda en el borde. */
const needle = computed(() => Math.min(50, Math.max(-50, reading.value?.cents ?? 0)) + 50);
</script>

<template>
  <AppDialog ref="dialog" title="Afinador" width="30rem" @closed="onClosed">
    <div v-if="problem" class="problem" role="alert">
      <p>{{ PROBLEMS[problem] }}</p>
      <button type="button" @click="start">Volver a intentar</button>
    </div>
    <template v-else>
      <div class="reading" :class="{ tuned, idle: !reading }">
        <p class="note" data-testid="tuner-note">{{ reading ? name(reading.target) : '–' }}</p>
        <div class="scale" aria-hidden="true">
          <span class="center" />
          <span v-if="reading" class="needle" :style="{ left: `${needle}%` }" />
        </div>
        <p class="verdict"><strong role="status">{{ verdict }}</strong> <span class="cents" data-testid="tuner-cents">{{ distance }}</span></p>
        <p class="heard">{{ reading && reading.heard !== reading.target ? `Suena ${pitchNameWithOctave(reading.heard, store.latinNames)}` : '' }}</p>
      </div>
      <div v-if="strings.length" class="strings" role="group" aria-label="Cuerda por afinar">
        <button
          v-for="{ midi, i } in strings"
          :key="i"
          type="button"
          class="string"
          :class="{ target: reading?.string === i }"
          :aria-pressed="chosen === i"
          :aria-label="`Cuerda ${i + 1}: ${name(midi)}${done.includes(i) ? ', afinada' : ''}`"
          @click="choose(i)"
        >
          <span class="number">{{ i + 1 }}</span>
          {{ name(midi) }}
          <svg class="check" :class="{ on: done.includes(i) }" viewBox="0 0 12 12" aria-hidden="true"><path d="m2.5 6.5 2.5 2.5 4.5-5.5" /></svg>
        </button>
      </div>
      <p class="hint">
        <template v-if="strings.length">Reconoce la cuerda sola; toca una para fijarla. </template>
        <template v-if="track?.capo">Quita la cejilla para afinar. </template>
        El sonido se analiza en tu equipo y no se graba.
      </p>
    </template>
  </AppDialog>
</template>

<style scoped>
.problem {
  display: grid;
  justify-items: start;
  gap: 1rem;
}

.reading {
  display: grid;
  justify-items: center;
}

.note {
  font-size: 4.5rem;
  font-weight: 700;
  line-height: 1.1;
}

.idle .note {
  color: var(--text-dim);
}

.scale {
  position: relative;
  width: 100%;
  height: 2.5rem;
  margin: 0.5rem 0;
  border-radius: var(--radius);
  background:
    repeating-linear-gradient(to right, var(--line) 0 1px, transparent 1px 10%) 0 0 / 100% 40% no-repeat,
    var(--well);
}

/* El margen en que ya está afinada. */
.center {
  position: absolute;
  inset: 0 45%;
  background: var(--surface-hover);
}

.needle {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 4px;
  margin-left: -2px;
  border-radius: 2px;
  background: var(--speed);
  transition: left 0.08s linear;
}

.tuned .needle {
  background: var(--text);
}

.verdict {
  font-size: var(--large);
}

.cents,
.heard,
.hint,
.number {
  color: var(--text-dim);
}

.cents {
  font-variant-numeric: tabular-nums;
}

/* Reserva su línea para que nada salte al aparecer. */
.heard {
  min-height: 1.35em;
}

.strings {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: 0.25rem;
  margin-top: 0.75rem;
}

.string {
  display: grid;
  justify-items: center;
  height: auto;
  padding: 0.375rem 0;
  border: 2px solid transparent;
  font-weight: 700;
}

.target {
  border-color: var(--speed);
}

.number {
  font-size: var(--small);
  font-weight: 400;
}

.string[aria-pressed="true"] .number {
  color: inherit;
}

.check {
  width: 0.875rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
  visibility: hidden;
}

.check.on {
  visibility: visible;
}

.hint {
  margin-top: 1rem;
  font-size: var(--small);
}

/* Teléfono acostado: la aguja y las cuerdas a la vez, sin desplazar. */
@media (max-height: 430px) {
  .reading {
    margin-top: -2.5rem;
  }

  .note {
    font-size: 2.5rem;
  }

  .scale {
    height: 1.5rem;
    margin: 0.25rem 0;
  }

  .strings {
    margin-top: 0;
  }

  .string {
    padding: 0.125rem 0;
  }
}
</style>
