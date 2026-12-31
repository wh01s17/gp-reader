<script setup lang="ts" generic="T extends string">
import { useId } from 'vue';

/** Opciones que se eligen mirando: cada una con su muestra dibujada en el slot. */
defineProps<{
  legend: string;
  options: readonly { id: T; name: string }[];
  /** Cuatro por fila en vez de tres. */
  four?: boolean;
}>();
const model = defineModel<T>({ required: true });
const name = useId();
</script>

<template>
  <fieldset class="picker" :class="{ four }">
    <legend class="legend">{{ legend }}</legend>
    <label v-for="option in options" :key="option.id" class="option">
      <input v-model="model" type="radio" :name="name" :value="option.id" />
      <span class="sample" aria-hidden="true"><slot :id="option.id" /></span>
      <span class="text">{{ option.name }}</span>
    </label>
  </fieldset>
</template>

<style scoped>
.picker {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem 0.5rem;
  margin: 0;
  padding: 0;
  border: 0;
}

.four {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.legend {
  padding: 0 0 0.25rem;
  color: var(--text-dim);
  font-size: var(--small);
}

.option {
  position: relative;
  display: grid;
  align-content: start;
  gap: 0.25rem;
  cursor: pointer;
}

.option input {
  position: absolute;
  inset: 0;
  z-index: 1;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

.sample {
  display: block;
  overflow: hidden;
  height: 3.25rem;
  border-radius: var(--radius);
  outline: 1px solid var(--line);
}

.text {
  font-size: var(--small);
  line-height: 1.2;
}

.option:has(:checked) .sample {
  outline: 3px solid var(--text);
  outline-offset: 1px;
}

.option:has(:checked) .text {
  font-weight: 700;
}

.option:has(:focus-visible) {
  outline: 2px solid var(--text);
  outline-offset: 5px;
  border-radius: 1px;
}

@media (hover: hover) {
  .option:hover .sample {
    outline-color: var(--text);
  }
}
</style>
