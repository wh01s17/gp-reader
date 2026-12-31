<script setup lang="ts">
import { shallowRef, useId, watch } from 'vue';

const props = defineProps<{
  /** Nombre completo, para lectores de pantalla. */
  label: string;
  /** Texto corto que se ve sobre el campo. Sin él, lo dice algo que está al lado. */
  caption?: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  /** La etiqueta visible aporta un dato que el nombre no dice, como los BPM. */
  captionInforms?: boolean;
}>();
const captionId = useId();
const emit = defineEmits<{ commit: [value: number] }>();

// Copia local: escribir 70 no debe pasar por 7. Se aplica al confirmar.
const text = shallowRef<string | number>(props.value);
watch(
  () => props.value,
  (value) => {
    text.value = value;
  },
);

function commit() {
  const value = Number(text.value);
  if (String(text.value).trim() !== '' && Number.isFinite(value) && value !== props.value) {
    emit('commit', Math.min(props.max, Math.max(props.min, Math.round(value))));
  }
  text.value = props.value;
}

function cancel(event: Event) {
  const input = event.target as HTMLInputElement;
  text.value = props.value;
  input.value = String(props.value);
  input.blur();
}
</script>

<template>
  <label class="field">
    <span v-if="caption" :id="captionId" class="caption" aria-hidden="true">{{ caption }}</span>
    <span class="box">
      <input
        v-model="text"
        class="input"
        type="number"
        inputmode="numeric"
        :aria-label="label"
        :aria-describedby="captionInforms ? captionId : undefined"
        :min="min"
        :max="max"
        @focus="($event.target as HTMLInputElement).select()"
        @change="commit"
        @keydown.enter="($event.target as HTMLInputElement).blur()"
        @keydown.esc="cancel"
      />
      <span v-if="unit" class="unit" aria-hidden="true">{{ unit }}</span>
    </span>
  </label>
</template>

<style scoped>
.field {
  display: grid;
  gap: 0.25rem;
}

.caption {
  color: var(--text-dim);
  font-size: var(--small);
  line-height: 1;
}

.box {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.15em;
  width: var(--field-width, 4rem);
  height: var(--control);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--well);
  cursor: text;
}

.box:focus-within {
  border-color: var(--text);
}

.input {
  /* Se ajusta a las cifras, así el número y su unidad quedan centrados juntos. */
  field-sizing: content;
  width: 1.9em;
  min-width: 1ch;
  padding: 0;
  border: 0;
  outline: 0;
  background: none;
  text-align: center;
  appearance: textfield;
}

@supports (field-sizing: content) {
  .input {
    width: auto;
  }
}

.input::-webkit-inner-spin-button {
  display: none;
}

.unit {
  color: var(--text-dim);
}
</style>
