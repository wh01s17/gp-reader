<script setup lang="ts">
import Stepper from './Stepper.vue';

/** Achicar, tamaño actual (un clic lo devuelve al 100 %) y agrandar. */
defineProps<{
  /** De qué es el tamaño, con artículo: «la hoja». */
  of: string;
  value: number;
  min: number;
  max: number;
}>();
defineEmits<{ step: [direction: 1 | -1]; reset: [] }>();
const percent = (value: number) => `${Math.round(value * 100)} %`;
</script>

<template>
  <Stepper
    :label="`Tamaño de ${of}`"
    :less="`Achicar ${of}`"
    :more="`Agrandar ${of}`"
    :text="percent(value)"
    :reset="`Tamaño ${percent(value)}, volver a 100 %`"
    :at-min="value <= min"
    :at-max="value >= max"
    @step="$emit('step', $event)"
    @reset="$emit('reset')"
  />
</template>
