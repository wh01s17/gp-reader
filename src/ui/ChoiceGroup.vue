<script setup lang="ts" generic="T extends string | number | boolean">
import { useId } from 'vue';

/** Opciones excluyentes con su título. En una fila (`row`) parecen un interruptor; `columns` las pone de a dos. */
defineProps<{
  legend: string;
  options: readonly (readonly [T, string])[];
  row?: boolean;
  columns?: boolean;
}>();
const model = defineModel<T>({ required: true });
const name = useId();
</script>

<template>
  <fieldset class="group">
    <legend class="legend">{{ legend }}</legend>
    <div :class="[row ? 'row' : 'list', { columns }]">
      <label v-for="[value, text] in options" :key="text" class="choice">
        <input v-model="model" type="radio" :name="name" :value="value" />
        <span>{{ text }}</span>
      </label>
    </div>
  </fieldset>
</template>

<style scoped>
.group {
  margin: 0;
  padding: 0;
  border: 0;
}

.legend {
  padding: 0 0 0.25rem;
  color: var(--text-dim);
  font-size: var(--small);
}

.list {
  display: grid;
}

.columns {
  grid-template-columns: 1fr 1fr;
}

.choice {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2rem;
  cursor: pointer;
}

.choice input {
  width: 1rem;
  height: 1rem;
  margin: 0;
  accent-color: var(--text);
}

.row {
  display: grid;
  grid-auto-columns: 1fr;
  grid-auto-flow: column;
  gap: 0.25rem;
}

.row .choice {
  position: relative;
  justify-content: center;
  height: var(--control);
  border-radius: var(--radius);
  background: var(--surface);
}

.row input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
}

.row .choice:has(:checked) {
  background: var(--text);
  color: var(--on-text);
}

.row .choice:has(:focus-visible) {
  outline: 2px solid var(--text);
  outline-offset: 2px;
}

@media (hover: hover) {
  .row .choice:hover:not(:has(:checked)) {
    background: var(--surface-hover);
  }
}

@media (forced-colors: active) {
  .row .choice {
    border: 1px solid ButtonText;
  }

  .row .choice:has(:checked) {
    border-width: 3px;
  }
}
</style>
