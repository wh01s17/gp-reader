<script setup lang="ts">
import { useId } from 'vue';
import { useSession } from '../../app/session';
import type { NoteNames, NoteScope } from '../../storage/preferences';

const session = useSession();
const { store } = session;
const id = useId();

const scopes: [NoteScope, string][] = [
  ['beat', 'Lo que suena'],
  ['next', 'Y la nota siguiente'],
  ['bar', 'Y el resto del compás'],
];
const names: [NoteNames, string][] = [
  ['none', 'Ninguno'],
  ['sounding', 'De las notas marcadas'],
  ['all', 'De todas'],
];
const spellings: [boolean, string][] = [
  [false, 'C D E'],
  [true, 'Do Re Mi'],
];
const checked = (event: Event) => (event.target as HTMLInputElement).checked;
</script>

<template>
  <button
    type="button"
    class="open"
    :popovertarget="id"
    aria-label="Opciones del mástil y el teclado"
    title="Opciones del mástil y el teclado"
    :disabled="!store.neck && !store.keyboard"
  >
    <svg class="icon" viewBox="0 0 20 20" aria-hidden="true">
      <path d="M3 6h6M13 6h4M3 14h2M9 14h8" />
      <circle cx="11" cy="6" r="2" />
      <circle cx="7" cy="14" r="2" />
    </svg>
  </button>
  <div :id="id" popover class="options">
    <fieldset class="group">
      <legend class="legend">Notas</legend>
      <label v-for="[value, text] in scopes" :key="value" class="choice">
        <input type="radio" :name="`${id}-scope`" :checked="store.noteScope === value" @change="session.setPreferences({ noteScope: value })" />
        {{ text }}
      </label>
    </fieldset>
    <fieldset class="group">
      <legend class="legend">Nombres</legend>
      <label v-for="[value, text] in names" :key="value" class="choice">
        <input type="radio" :name="`${id}-names`" :checked="store.noteNames === value" @change="session.setPreferences({ noteNames: value })" />
        {{ text }}
      </label>
    </fieldset>
    <fieldset class="group">
      <legend class="legend">Escritura</legend>
      <label v-for="[value, text] in spellings" :key="text" class="choice">
        <input type="radio" :name="`${id}-spelling`" :checked="store.latinNames === value" @change="session.setPreferences({ latinNames: value })" />
        {{ text }}
      </label>
    </fieldset>
    <div class="group">
      <label class="choice">
        <input type="checkbox" :checked="store.leftHanded" @change="session.setPreferences({ leftHanded: checked($event) })" />
        Mástil para zurdos
      </label>
      <label class="choice">
        <input type="checkbox" :checked="store.fitKeyboard" @change="session.setPreferences({ fitKeyboard: checked($event) })" />
        Teclado solo con las octavas de la pista
      </label>
    </div>
  </div>
</template>

<style scoped>
.open {
  display: grid;
  place-items: center;
  width: var(--control);
  padding: 0;
  anchor-name: --instrument-options;
}

.icon {
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
}

.options {
  /* Sin posicionamiento por ancla queda bajo la cabecera, a la derecha. */
  inset: 3.75rem 1rem auto auto;
  max-width: calc(100vw - 2rem);
  margin: 0;
  padding: 1rem;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--ground);
  color: var(--text);
}

@supports (anchor-name: --a) {
  .options {
    inset: auto;
    margin-top: 0.5rem;
    position-anchor: --instrument-options;
    position-area: bottom span-right;
    position-try-fallbacks: flip-inline;
  }
}

.group {
  display: grid;
  margin: 0;
  padding: 0;
  border: 0;
}

.group + .group {
  margin-top: 0.75rem;
}

.legend {
  padding: 0;
  color: var(--text-dim);
  font-size: var(--small);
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
</style>
