<script setup lang="ts">
/** Bajar, valor actual (un clic lo devuelve al normal) y subir. */
defineProps<{
  label: string;
  less: string;
  more: string;
  text: string;
  /** Cómo se lee el valor, con lo que hace el clic. */
  reset: string;
  atMin: boolean;
  atMax: boolean;
}>();
defineEmits<{ step: [direction: 1 | -1]; reset: [] }>();
</script>

<template>
  <div class="stepper" role="group" :aria-label="label">
    <button type="button" class="step" :aria-label="less" :title="less" :disabled="atMin" @click="$emit('step', -1)">
      <svg class="sign" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /></svg>
    </button>
    <button type="button" class="value" :aria-label="reset" :title="reset" @click="$emit('reset')">{{ text }}</button>
    <button type="button" class="step" :aria-label="more" :title="more" :disabled="atMax" @click="$emit('step', 1)">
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

.value {
  width: 4rem;
  padding: 0;
  background: none;
  font-variant-numeric: tabular-nums;
}
</style>
