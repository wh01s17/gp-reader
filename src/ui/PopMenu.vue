<script setup lang="ts">
import { shallowRef, useId, useTemplateRef } from 'vue';

/**
 * Botón con icono que abre un panel anclado a él. El contenido se crea al abrir. El panel recibe el foco,
 * para que Tab siga por su contenido aunque se abra con un atajo, y al cerrarse lo devuelve.
 */
defineProps<{
  label: string;
  title?: string;
  shortcut?: string;
  disabled?: boolean;
  /** Botón con texto, del ancho disponible. */
  text?: boolean;
  /** Con texto y del aspecto de los demás botones. */
  solid?: boolean;
  /** Sin fondo, como el menú de un programa. */
  flat?: boolean;
  /** Lo que abre es una lista de `MenuList`. */
  menu?: boolean;
  /** Marcado, como un botón pulsado. */
  on?: boolean;
  /** El panel se abre al costado del botón y no debajo. */
  aside?: boolean;
}>();
const emit = defineEmits<{ open: [] }>();
const id = useId();
const panel = useTemplateRef<HTMLDivElement>('panel');
const open = shallowRef(false);
const close = () => panel.value?.hidePopover();
function onToggle(event: Event): void {
  open.value = (event as ToggleEvent).newState === 'open';
  if (open.value) emit('open');
}
const anchor = `--pop-${id}`;
</script>

<template>
  <button
    type="button"
    class="trigger"
    :class="{ text, solid, flat, on }"
    :style="{ anchorName: anchor }"
    :popovertarget="id"
    :aria-haspopup="menu ? 'menu' : undefined"
    :aria-label="label"
    :title="title ?? label"
    :data-shortcut="shortcut"
    :disabled="disabled"
  >
    <slot name="icon" />
  </button>
  <!-- Quien contiene el botón puede impedir que tome el foco: en el panel sí hace falta. -->
  <div :id="id" ref="panel" popover autofocus tabindex="-1" class="panel" :class="{ aside, list: menu }" :style="{ positionAnchor: anchor }" @toggle="onToggle" @mousedown.stop>
    <slot :open="open" :close="close" />
  </div>
</template>

<style scoped>
.trigger {
  display: grid;
  flex: none;
  place-items: center;
  width: var(--control);
  padding: 0;
}

.trigger.text {
  display: flex;
  align-items: center;
  width: 100%;
  height: auto;
  min-height: 2rem;
  background: none;
}

.trigger.solid {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  width: auto;
  padding: 0 0.75rem;
}

.trigger.flat:not(:hover) {
  background: none;
}

.trigger.solid :deep(svg) {
  width: 1.25rem;
}

.trigger.on {
  background: var(--text);
  color: var(--on-text);
}

.trigger:not(.text, .solid) :deep(svg) {
  width: 1.375rem;
}

.trigger:not(.text) :deep(svg) {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.panel:focus {
  outline: none;
}

.panel {
  /* Sin posicionamiento por ancla queda bajo la cabecera, a la derecha. */
  inset: 3.75rem 1rem auto auto;
  max-width: calc(100vw - 2rem);
  max-height: calc(100dvh - 5rem);
  margin: 0;
  padding: 0.75rem;
  overflow: auto;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--ground);
  color: var(--text);
}

@supports (anchor-name: --a) {
  .panel {
    inset: auto;
    /* Al costado, para que uno ancho no quede pegado al borde de la ventana. */
    margin: 0.5rem 0 0 0.5rem;
    position-area: bottom span-left;
    position-try-fallbacks: flip-inline, bottom span-all;
  }

  /* Los de una barra caen desde el inicio de su nombre. */
  .panel.list {
    margin-inline: 0;
    position-area: bottom span-right;
  }

  /* Centrado en el botón, y corrido lo justo para no salirse de la ventana. */
  .panel.aside {
    margin: 0 0.5rem;
    position-area: right span-all;
    position-try-fallbacks: bottom span-all;
  }
}

/* En un teléfono de pie, bajo la cabecera y sin pegarse al borde. */
@media (max-width: 760px) {
  .panel:not(.aside) {
    position-area: none;
    inset: 4rem 1rem auto auto;
    margin: 0;
  }
}
</style>
