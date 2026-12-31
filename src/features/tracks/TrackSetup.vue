<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import { useSession } from '../../app/session';
import { findInstruments } from '../../domain/instruments';
import { pitchNameWithOctave, tuningLabel } from '../../domain/pitch';
import { TUNING_GROUPS } from '../../domain/tunings';
import type { TrackView } from '../../domain/types';
import ChoiceGroup from '../../ui/ChoiceGroup.vue';
import Stepper from '../../ui/Stepper.vue';

/** Cómo es el instrumento en la canción: nombre, sonido, cuerdas y cejilla. Todo se puede deshacer. */
const props = defineProps<{ track: TrackView }>();
const session = useSession();
const { store } = session;
const families = findInstruments();
const LOWEST = 12;
const HIGHEST = 96;
const LAST_CAPO = 12;

const KEEP = [
  ['frets', 'Los trastes'],
  ['sound', 'El sonido'],
] as const;
const keep = shallowRef<'frets' | 'sound'>('frets');

const strings = computed(() => props.track.writtenTuning);
/** Como estaba al abrir el panel: ahí vuelve un clic en la nota. */
const opened = [...props.track.writtenTuning];
const back = (i: number) =>
  (opened.length === strings.value.length ? opened[i] : strings.value[i]) ?? 0;
const chosen = computed(() => strings.value.join());
const known = computed(() =>
  TUNING_GROUPS.some(({ presets }) => presets.some((each) => each.strings.join() === chosen.value)),
);
const name = (midi: number) => pitchNameWithOctave(midi, store.latinNames);
const label = (tuning: number[]) => tuningLabel(tuning, store.latinNames);
const picked = (event: Event) => (event.target as HTMLInputElement | HTMLSelectElement).value;

const setTuning = (tuning: number[]) => session.setUpTrack({ tuning, keep: keep.value });
const setCapo = (capo: number) => session.setUpTrack({ capo, keep: keep.value });

function rename(event: Event): void {
  const input = event.target as HTMLInputElement;
  if (input.value.trim()) session.setUpTrack({ name: input.value });
  else input.value = props.track.name;
}
</script>

<template>
  <div class="setup">
    <p class="hint">Queda guardado en la canción.</p>
    <label class="field">
      <span class="caption">Nombre</span>
      <input class="text" type="text" :value="track.name" autocomplete="off" @change="rename" @keydown.enter="rename" />
    </label>
    <label v-if="track.kind !== 'percussion'" class="field">
      <span class="caption">Instrumento</span>
      <select :value="track.program" @change="session.setUpTrack({ program: Number(picked($event)) })">
        <optgroup v-for="family in families" :key="family.name" :label="family.name">
          <option v-for="item in family.instruments" :key="item.program" :value="item.program">{{ item.name }}</option>
        </optgroup>
      </select>
    </label>
    <template v-if="strings.length">
      <div class="keep">
        <ChoiceGroup v-model="keep" legend="Al cambiar las cuerdas o la cejilla, mantener" :options="KEEP" row />
        <p class="hint">{{ keep === 'frets' ? 'Los números no cambian y suena distinto.' : 'Suena igual en otros trastes. Lo que no alcanza cambia de octava.' }}</p>
      </div>
      <label class="field">
        <span class="caption">Afinación</span>
        <select :value="chosen" @change="setTuning(picked($event).split(',').map(Number))">
          <option v-if="!known" :value="chosen">A medida: {{ label(strings) }}</option>
          <optgroup v-for="group in TUNING_GROUPS" :key="group.name" :label="group.name">
            <option v-for="preset in group.presets" :key="preset.strings.join()" :value="preset.strings.join()">{{ preset.name }}: {{ label(preset.strings) }}</option>
          </optgroup>
        </select>
      </label>
      <div>
        <div v-for="(midi, i) in strings" :key="i" class="line">
          <span aria-hidden="true">{{ i + 1 }}.ª cuerda</span>
          <Stepper
            :label="`Cuerda ${i + 1} de la canción`"
            :less="`Bajar la cuerda ${i + 1} de la canción`"
            :more="`Subir la cuerda ${i + 1} de la canción`"
            :text="name(midi)"
            :reset="`Cuerda ${i + 1}: ${name(midi)}, volver a ${name(back(i))}`"
            :at-min="midi <= LOWEST"
            :at-max="midi >= HIGHEST"
            @step="setTuning(strings.with(i, midi + $event))"
            @reset="setTuning(strings.with(i, back(i)))"
          />
        </div>
        <div class="line">
          <span aria-hidden="true">Cejilla</span>
          <Stepper
            label="Cejilla"
            less="Bajar la cejilla"
            more="Subir la cejilla"
            :text="track.capo ? `Traste ${track.capo}` : 'Sin cejilla'"
            :reset="track.capo ? `Cejilla en el traste ${track.capo}, quitarla` : 'Sin cejilla'"
            :at-min="track.capo <= 0"
            :at-max="track.capo >= LAST_CAPO"
            @step="setCapo(track.capo + $event)"
            @reset="setCapo(0)"
          />
        </div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.setup {
  --control: 2.25rem;
  display: grid;
  gap: 0.75rem;
  width: 19rem;
  max-width: 100%;
}

.field,
.keep {
  display: grid;
  gap: 0.25rem;
}

.caption,
.hint {
  color: var(--text-dim);
  font-size: var(--small);
}

.hint {
  margin: 0;
}

.text {
  width: 100%;
  height: var(--control);
  padding: 0 0.5rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--well);
}

.line {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>
