<script setup lang="ts">
/** Achicar, tamaño actual (un clic lo devuelve al 100 %) y agrandar. */
defineProps<{
  /** De qué es el tamaño, con artículo: «la hoja». */
  of: string;
  value: number;
  min: number;
  max: number;
}>();
defineEmits<{ step: [direction: 1 | -1]; reset: [] }>();
</script>

<template>
  <div class="stepper" role="group" :aria-label="`Tamaño de ${of}`">
    <button type="button" class="step" :aria-label="`Achicar ${of}`" :disabled="value <= min" @click="$emit('step', -1)">
      <svg class="sign" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /></svg>
    </button>
    <button type="button" class="percent" :aria-label="`Tamaño ${Math.round(value * 100)} %, volver a 100 %`" title="Volver a 100 %" @click="$emit('reset')">
      {{ Math.round(value * 100) }} %
    </button>
    <button type="button" class="step" :aria-label="`Agrandar ${of}`" :disabled="value >= max" @click="$emit('step', 1)">
      <svg class="sign" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4v12" /></svg>
    </button>
  </div>
</template>

<style scoped>
.stepper {
  display: flex;
  gap: 0.25rem;
}

.step {
  display: grid;
  place-items: center;
  width: var(--control);
  padding: 0;
}

.sign {
  width: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.25;
  stroke-linecap: round;
}

.percent {
  width: 4rem;
  padding: 0;
  background: none;
  font-variant-numeric: tabular-nums;
}
</style>
