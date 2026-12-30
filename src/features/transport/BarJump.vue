<script setup lang="ts">
import { nextTick, shallowRef, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';

const session = useSession();
const { store } = session;
const trigger = useTemplateRef<HTMLButtonElement>('trigger');
const input = useTemplateRef<HTMLInputElement>('input');
// El borrador no sigue al cursor mientras la canción avanza.
const editing = shallowRef(false);

async function edit() {
  editing.value = true;
  await nextTick();
  if (!input.value) return;
  input.value.value = String(store.bar + 1);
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

function jump() {
  if (!input.value) return;
  session.goToBar(input.value.valueAsNumber - 1);
  editing.value = false;
}
</script>

<template>
  <form v-if="editing" class="jump" @submit.prevent="jump" @keydown.esc.prevent="cancel" @focusout="leave">
    <label>Compás
      <input ref="input" type="number" aria-label="Ir al compás" inputmode="numeric" enterkeyhint="go"
        min="1" :max="store.info?.barCount" required />
    </label>
    <button type="submit" class="confirm" aria-label="Confirmar salto" @mousedown.prevent>
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m2 8 4 4 8-9" /></svg>
    </button>
  </form>
  <button v-else ref="trigger" class="jump" type="button" :disabled="!store.ready"
    title="Ir a un compás" @click="edit">
    <span>Compás {{ store.bar + 1 }} de {{ store.info?.barCount }}</span>
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="m3 10 8-8 3 3-8 8-4 1zM9 4l3 3" />
    </svg>
  </button>
</template>

<style scoped>
.jump {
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

input::-webkit-inner-spin-button {
  display: none;
}
</style>
