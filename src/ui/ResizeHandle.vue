<script setup lang="ts">
/** Tirador para cambiar un tamaño arrastrando o con las flechas. Doble clic: el de siempre. */
const props = defineProps<{
  label: string;
  /** En porcentaje. */
  value: number;
  min: number;
  max: number;
  /** Separa dos cosas lado a lado: se mueve en horizontal. */
  vertical?: boolean;
}>();
const emit = defineEmits<{
  start: [];
  /** Píxeles desde donde empezó, hacia abajo o a la derecha. */
  drag: [distance: number];
  step: [direction: 1 | -1];
  reset: [];
}>();

let from: number | null = null;
const at = (event: PointerEvent) => (props.vertical ? event.clientX : event.clientY);
function onPointerdown(event: PointerEvent) {
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  from = at(event);
  emit('start');
}
function onPointermove(event: PointerEvent) {
  if (from !== null) emit('drag', at(event) - from);
}
function onKeydown(event: KeyboardEvent) {
  const [less, more] = props.vertical ? ['ArrowLeft', 'ArrowRight'] : ['ArrowUp', 'ArrowDown'];
  if (event.key !== less && event.key !== more) return;
  // Si no, las flechas también moverían la canción.
  event.preventDefault();
  event.stopPropagation();
  emit('step', event.key === more ? 1 : -1);
}
</script>

<template>
  <div
    class="handle"
    :class="{ vertical }"
    role="separator"
    tabindex="0"
    :aria-orientation="vertical ? 'vertical' : 'horizontal'"
    :aria-label="label"
    :aria-valuenow="Math.round(value)"
    :aria-valuemin="min"
    :aria-valuemax="max"
    title="Arrastra para cambiar el tamaño"
    @pointerdown="onPointerdown"
    @pointermove="onPointermove"
    @pointerup="from = null"
    @pointercancel="from = null"
    @dblclick="$emit('reset')"
    @keydown="onKeydown"
  />
</template>

<style scoped>
.handle {
  display: grid;
  flex: none;
  place-items: center;
  height: 0.75rem;
  cursor: ns-resize;
  touch-action: none;
}

.handle::before {
  width: 3rem;
  height: 4px;
  border-radius: 2px;
  background: var(--surface-hover);
  content: "";
}

.vertical {
  width: 24px;
  height: auto;
  cursor: ew-resize;
}

.vertical::before {
  width: 4px;
  height: 3rem;
}

@media (hover: hover) {
  .handle:hover::before {
    background: var(--line);
  }
}
</style>
