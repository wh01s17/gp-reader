<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{ label: string; value: number }>();
defineEmits<{ change: [value: number] }>();
const percent = computed(() => Math.round(props.value * 100));
</script>

<template>
  <input
    class="volume"
    type="range"
    min="0"
    max="100"
    :aria-label="label"
    :aria-valuetext="`${percent} %`"
    :title="`${label}: ${percent} %`"
    :value="percent"
    :style="{ '--fill': `${percent}%` }"
    @input="$emit('change', Number(($event.target as HTMLInputElement).value) / 100)"
    @pointerup="($event.target as HTMLInputElement).blur()"
  />
</template>

<style scoped>
.volume {
  --track: 4px;
  --thumb: 14px;
  width: 100%;
  min-width: 0;
  height: 1.5rem;
  margin: 0;
  background: none;
  appearance: none;
  cursor: pointer;
}

.volume::-webkit-slider-runnable-track {
  height: var(--track);
  border-radius: 2px;
  background: linear-gradient(to right, var(--text-dim) var(--fill), var(--line) var(--fill));
}

.volume::-webkit-slider-thumb {
  width: var(--thumb);
  height: var(--thumb);
  margin-top: calc((var(--track) - var(--thumb)) / 2);
  border-radius: 50%;
  background: var(--text);
  appearance: none;
}

.volume::-moz-range-track {
  height: var(--track);
  border-radius: 2px;
  background: var(--line);
}

.volume::-moz-range-progress {
  height: var(--track);
  border-radius: 2px;
  background: var(--text-dim);
}

.volume::-moz-range-thumb {
  width: var(--thumb);
  height: var(--thumb);
  border: 0;
  border-radius: 50%;
  background: var(--text);
}
</style>
