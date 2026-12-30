<script setup lang="ts">
import { ref, watch } from 'vue';

const props = defineProps<{ label: string; value: number; min: number; max: number }>();
const emit = defineEmits<{ commit: [value: number] }>();

const text = ref(String(props.value));
watch(
  () => props.value,
  (value) => {
    text.value = String(value);
  },
);

/** Aplica al confirmar, no por cada tecla: escribir 70 no debe pasar por 7. */
function commit() {
  const value = Number(text.value);
  if (String(text.value).trim() !== '' && Number.isFinite(value) && value !== props.value) {
    emit('commit', Math.min(props.max, Math.max(props.min, Math.round(value))));
  }
  text.value = String(props.value);
}
</script>

<template>
  <input
    v-model="text"
    type="number"
    inputmode="numeric"
    :aria-label="label"
    :min="min"
    :max="max"
    @focus="($event.target as HTMLInputElement).select()"
    @change="commit"
    @keydown.enter="($event.target as HTMLInputElement).blur()"
    @keydown.esc="text = String(value); ($event.target as HTMLInputElement).blur()"
  />
</template>
