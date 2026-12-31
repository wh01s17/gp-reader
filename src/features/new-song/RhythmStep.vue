<script setup lang="ts">
import { computed } from 'vue';
import { meterName } from '../../domain/metronome';
import {
  canSwing,
  MAX_BARS,
  MAX_TEMPO,
  METERS,
  MIN_TEMPO,
  type NewSong,
  STYLES,
  type Swing,
} from '../../domain/newSong';
import ChoiceGroup from '../../ui/ChoiceGroup.vue';
import NumberField from '../../ui/NumberField.vue';

const props = defineProps<{ song: NewSong }>();
const emit = defineEmits<{ change: [part: Partial<NewSong>] }>();
const meters = METERS.map((meter) => [meterName(meter), meterName(meter)] as const);
const FIGURES = [
  ['quarter', 'Negras'],
  ['eighth', 'Corcheas'],
  ['triplet', 'Tresillos'],
  ['sixteenth', 'Semicorcheas'],
] as const;
const SWINGS = [
  ['none', 'Sin swing'],
  ['eighth', 'En las corcheas'],
  ['sixteenth', 'En las semicorcheas'],
] as const;

const meter = computed({
  get: () => meterName(props.song.meter),
  set: (name: string) => {
    const found = METERS.find((option) => meterName(option) === name);
    if (found) emit('change', { meter: found });
  },
});
const figure = computed({
  get: () => props.song.figure,
  set: (value) => emit('change', { figure: value }),
});
const swing = computed({
  get: () => props.song.swing,
  set: (value: Swing) => emit('change', { swing: value }),
});
/** De dónde salió: nadie lo marcó a mano. */
const bySwingStyle = computed(() => {
  const { swing: offered, name } = STYLES[props.song.style];
  return offered !== 'none' && offered === props.song.swing ? name : '';
});
</script>

<template>
  <ChoiceGroup v-model="meter" class="meters" legend="Compás" :options="meters" row />
  <div class="numbers">
    <NumberField label="Negras por minuto" caption="Tempo (BPM)" :value="song.tempo" :min="MIN_TEMPO" :max="MAX_TEMPO" @commit="emit('change', { tempo: $event })" />
    <NumberField label="Cantidad de compases" caption="Compases" :value="song.bars" :min="1" :max="MAX_BARS" @commit="emit('change', { bars: $event })" />
    <p class="hint">Puedes agregar o quitar compases mientras escribes.</p>
  </div>
  <ChoiceGroup v-model="figure" class="wrap" legend="Subdivisión: la figura con que partes escribiendo" :options="FIGURES" row />
  <div>
    <ChoiceGroup v-if="canSwing(song.meter)" v-model="swing" class="wrap" legend="Swing: la primera de cada dos dura más" :options="SWINGS" row />
    <p v-if="!canSwing(song.meter)" class="hint">En {{ meterName(song.meter) }} las corcheas ya se agrupan de a tres: no lleva swing.</p>
    <p v-else-if="bySwingStyle" class="hint">Viene con el estilo {{ bySwingStyle }}. Elige «Sin swing» para quitarlo.</p>
  </div>
</template>

<style scoped>
.numbers {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.75rem 1rem;
  --field-width: 6rem;
}

.hint {
  flex: 1 1 12rem;
  color: var(--text-dim);
  font-size: var(--small);
}

div > .hint:last-child:not(:first-child) {
  margin-top: 0.375rem;
}

/* No caben todos en una fila en el teléfono. */
@media (width < 560px) {
  .meters :deep(.row) {
    grid-auto-flow: row;
    grid-template-columns: repeat(4, 1fr);
  }

  .wrap :deep(.row) {
    grid-auto-flow: row;
    grid-template-columns: 1fr 1fr;
  }
}
</style>
