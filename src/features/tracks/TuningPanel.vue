<script setup lang="ts">
import { computed, useId } from 'vue';
import { useSession } from '../../app/session';
import { pitchNameWithOctave, tuningLabel } from '../../domain/pitch';
import { MAX_RETUNE, presetsFor, sameTuning } from '../../domain/tunings';
import type { TrackView } from '../../domain/types';
import Stepper from '../../ui/Stepper.vue';
import TransposeStepper from '../mixer/TransposeStepper.vue';

/** Afinación y tono de una pista. Los trastes no cambian: cambia lo que se oye. */
const props = defineProps<{ track: TrackView }>();
const session = useSession();
const { store } = session;
const id = useId();
const FILE = 'file';
const CUSTOM = 'custom';

const presets = computed(() =>
  presetsFor(props.track.writtenTuning).filter(
    ({ strings }) => !sameTuning(strings, props.track.writtenTuning),
  ),
);
const chosen = computed(() => {
  const { tuning, writtenTuning } = props.track;
  if (sameTuning(tuning, writtenTuning)) return FILE;
  const at = presets.value.findIndex(({ strings }) => sameTuning(strings, tuning));
  return at < 0 ? CUSTOM : String(at);
});
const label = (tuning: number[]) => tuningLabel(tuning, store.latinNames);
const name = (midi: number) => pitchNameWithOctave(midi, store.latinNames);
const set = (tuning: number[] | null) => session.setTrackTuning(props.track.index, tuning);

const choose = (value: string) =>
  set(value === FILE ? null : (presets.value[Number(value)]?.strings ?? null));
const written = (i: number) => props.track.writtenTuning[i] ?? 0;
const setString = (i: number, midi: number) => set(props.track.tuning.with(i, midi));
</script>

<template>
  <div class="tuning">
    <template v-if="track.tuning.length">
      <label :for="id">Afinación</label>
      <select :id="id" :value="chosen" @change="choose(($event.target as HTMLSelectElement).value)">
        <option :value="FILE">La del archivo: {{ label(track.writtenTuning) }}</option>
        <option v-for="(preset, i) in presets" :key="i" :value="String(i)">{{ preset.name }}: {{ label(preset.strings) }}</option>
        <option v-if="chosen === CUSTOM" :value="CUSTOM">A medida: {{ label(track.tuning) }}</option>
      </select>
      <div v-for="(midi, i) in track.tuning" :key="i" class="line">
        <span aria-hidden="true">{{ i + 1 }}.ª cuerda</span>
        <Stepper
          :label="`Cuerda ${i + 1}`"
          :less="`Bajar la cuerda ${i + 1}`"
          :more="`Subir la cuerda ${i + 1}`"
          :text="name(midi)"
          :reset="`Cuerda ${i + 1}: ${name(midi)}, volver a ${name(written(i))}`"
          :at-min="midi <= written(i) - MAX_RETUNE"
          :at-max="midi >= written(i) + MAX_RETUNE"
          @step="setString(i, midi + $event)"
          @reset="setString(i, written(i))"
        />
      </div>
      <button type="button" title="Afinador (T)" @click="session.openTuner()">Afinar con el micrófono</button>
    </template>
    <div class="line tone">
      <span aria-hidden="true">Tono de la pista</span>
      <TransposeStepper :of="track.name" :value="store.mixes[track.index]?.transpose ?? 0" @change="session.setTrackTranspose(track.index, $event)" />
    </div>
  </div>
</template>

<style scoped>
.tuning {
  --control: 2.25rem;
  display: grid;
  gap: 0.25rem;
  width: 17rem;
  max-width: 100%;
}

select {
  width: 100%;
  height: var(--control);
  margin-bottom: 0.25rem;
  padding: 0 0.5rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--well);
  color: var(--text);
  font: inherit;
}

.line {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.tone:not(:first-child) {
  margin-top: 0.25rem;
  padding-top: 0.5rem;
  border-top: 1px solid var(--surface-hover);
}
</style>
