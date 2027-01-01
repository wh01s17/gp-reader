<script setup lang="ts">
import { shallowRef, watch } from 'vue';

const props = defineProps<{
  caption?: string;
  /** Nombre para lectores de pantalla, si no hay texto a la vista. */
  label?: string;
  value: string;
  disabled?: boolean;
  placeholder?: string;
  rows?: number;
}>();
const emit = defineEmits<{ commit: [value: string] }>();

// Copia local: que algo se redibuje mientras se escribe no borra lo escrito.
const text = shallowRef(props.value);
watch(
  () => props.value,
  (value) => {
    text.value = value;
  },
);
/** También con Escape: si eso cierra el panel, Firefox puede no avisar del cambio. */
function commit(): void {
  if (text.value !== props.value) emit('commit', text.value);
}
</script>

<template>
  <label class="field">
    <span v-if="caption" class="caption">{{ caption }}</span>
    <textarea v-if="rows" v-model="text" class="text area" :rows="rows" spellcheck="false" :aria-label="label" :disabled="disabled" @change="commit" @keydown.esc="commit" />
    <input v-else v-model="text" class="text" type="text" autocomplete="off" :aria-label="label" :disabled="disabled" :placeholder="placeholder" @change="commit" @keydown.esc="commit" @keydown.enter="commit" />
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
}

.text {
  width: 100%;
  height: var(--control);
  padding: 0 0.5rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--well);
  color: var(--text);
  font: inherit;
}

.area {
  height: auto;
  padding: 0.5rem;
  line-height: 1.5;
  resize: vertical;
}

/* Con menos de 16 px, el iPhone acerca la página al escribir. */
@media (pointer: coarse) {
  .text {
    font-size: 1rem;
  }
}
</style>
