<script setup lang="ts">
import { MAX_TRANSPOSE, transposeText } from '../../domain/transpose';
import Stepper from '../../ui/Stepper.vue';

/** Semitonos hacia abajo o hacia arriba; el número vuelve a cero. */
defineProps<{
  /** De qué es el tono, con artículo: «la canción». */
  of: string;
  value: number;
}>();
defineEmits<{ change: [semitones: number] }>();
</script>

<template>
  <Stepper
    :label="`Tono de ${of}, en semitonos`"
    :less="`Bajar un semitono ${of}`"
    :more="`Subir un semitono ${of}`"
    :text="transposeText(value)"
    :reset="`Tono de ${of}: ${transposeText(value)}, volver a 0`"
    :at-min="value <= -MAX_TRANSPOSE"
    :at-max="value >= MAX_TRANSPOSE"
    @step="$emit('change', value + $event)"
    @reset="$emit('change', 0)"
  />
</template>
