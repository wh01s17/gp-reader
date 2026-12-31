<script setup lang="ts">
import { nextTick, shallowRef, useTemplateRef } from 'vue';

/** Un dato que se lee y, con un clic, se escribe en el mismo lugar. */
const props = defineProps<{
  /** Lo que se lee. */
  text: string;
  title: string;
  /** Nombre del campo, para lectores de pantalla. */
  label: string;
  confirm: string;
  value: number;
  min?: number;
  max?: number;
  disabled?: boolean;
  /** Lo que acompaña al campo mientras se escribe. */
  before?: string;
  after?: string;
}>();
const emit = defineEmits<{ commit: [value: number] }>();
const trigger = useTemplateRef<HTMLButtonElement>('trigger');
const input = useTemplateRef<HTMLInputElement>('input');
// El borrador no sigue al dato, que puede cambiar mientras la canción avanza.
const editing = shallowRef(false);

async function edit() {
  editing.value = true;
  await nextTick();
  if (!input.value) return;
  input.value.value = String(props.value);
  input.value.focus();
  input.value.select();
}

async function cancel() {
  editing.value = false;
  await nextTick();
  trigger.value?.focus({ preventScroll: true });
}

function leave(event: FocusEvent) {
  if (!(event.currentTarget as HTMLFormElement).contains(event.relatedTarget as Node | null))
    editing.value = false;
}

function commit() {
  if (!input.value) return;
  emit('commit', input.value.valueAsNumber);
  editing.value = false;
}
</script>

<template>
  <form v-if="editing" class="quick" @submit.prevent="commit" @keydown.esc.prevent="cancel" @focusout="leave">
    <label>{{ before }}
      <input ref="input" type="number" :aria-label="label" inputmode="numeric" enterkeyhint="go" :min="min" :max="max" required />
      {{ after }}
    </label>
    <button type="submit" class="confirm" :aria-label="confirm" @mousedown.prevent>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m2 8 4 4 8-9" /></svg>
    </button>
  </form>
  <button v-else ref="trigger" class="quick" type="button" :disabled="disabled" :title="title" @click="edit">
    <span>{{ text }}</span>
    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 10 8-8 3 3-8 8-4 1zM9 4l3 3" /></svg>
  </button>
</template>

<style scoped>
.quick {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  height: 1.5rem;
  padding: 0 0.25rem;
  background: none;
  color: var(--text-dim);
  font-size: var(--small);
  line-height: 1;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

label {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}

.confirm {
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 100%;
  padding: 0;
  color: var(--text);
}

svg {
  width: 0.875rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linejoin: round;
}

input {
  width: 3.25rem;
  padding: 0;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--well);
  color: var(--text);
  text-align: center;
  font-size: 1rem;
  appearance: textfield;
}

input:focus-visible {
  outline-offset: -1px;
}

input::-webkit-inner-spin-button {
  display: none;
}
</style>
