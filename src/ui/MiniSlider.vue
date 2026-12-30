<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(
  defineProps<{
    label: string;
    /** De 0 a 1. */
    value: number;
    /** Cómo se lee el valor: "70 %", "centro". */
    text: string;
    /** Desde dónde se pinta el relleno: 0 en un volumen, 0.5 en un paneo. */
    origin?: number;
  }>(),
  { origin: 0 },
);
defineEmits<{ change: [value: number]; reset: [] }>();
const percent = computed(() => Math.round(props.value * 100));
const fill = computed(() => {
  const ends = [props.origin * 100, percent.value].sort((a, b) => a - b);
  return { '--from': `${ends[0]}%`, '--to': `${ends[1]}%` };
});
</script>

<template>
  <input
    class="mini"
    type="range"
    min="0"
    max="100"
    :aria-label="label"
    :aria-valuetext="text"
    :title="`${label}: ${text}`"
    :value="percent"
    :style="fill"
    :class="{ centered: origin === 0.5 }"
    @input="$emit('change', Number(($event.target as HTMLInputElement).value) / 100)"
    @dblclick="$emit('reset')"
    @pointerup="($event.target as HTMLInputElement).blur()"
  />
</template>

<style scoped>
.mini {
  --track: 4px;
  --thumb: 0.8125rem;
  --paint: linear-gradient(
    to right,
    var(--line) var(--from),
    var(--text-dim) var(--from) var(--to),
    var(--line) var(--to)
  );
  width: 100%;
  min-width: 0;
  /* Lo mínimo para acertarle sin esfuerzo. */
  height: max(1.5rem, 24px);
  margin: 0;
  background: none;
  appearance: none;
  cursor: pointer;
}

/* La marca del centro: dice que es un paneo y dónde queda parejo. */
.centered {
  background: linear-gradient(var(--line), var(--line)) center / 2px 10px no-repeat;
}

.mini::-webkit-slider-runnable-track {
  height: var(--track);
  border-radius: 2px;
  background: var(--paint);
}

.mini::-webkit-slider-thumb {
  width: var(--thumb);
  height: var(--thumb);
  margin-top: calc((var(--track) - var(--thumb)) / 2);
  border-radius: 50%;
  background: var(--text);
  appearance: none;
}

.mini::-moz-range-track {
  height: var(--track);
  border-radius: 2px;
  background: var(--paint);
}

.mini::-moz-range-thumb {
  width: var(--thumb);
  height: var(--thumb);
  border: 0;
  border-radius: 50%;
  background: var(--text);
}
</style>
