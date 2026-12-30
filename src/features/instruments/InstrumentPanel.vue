<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import { clampScale } from '../../storage/preferences';
import KeyboardView from './KeyboardView.vue';
import NeckView from './NeckView.vue';

/** Un panel para el mástil y otro para el teclado, cada uno con su tamaño y su lado de la hoja. */
const props = defineProps<{ board: 'neck' | 'keyboard' }>();
const session = useSession();
const { store } = session;
const BOARDS = {
  neck: { name: 'mástil', label: 'Mástil', height: 170, scale: 'neckScale', side: 'neckPosition' },
  keyboard: {
    name: 'teclado',
    label: 'Teclado',
    height: 92,
    scale: 'keyboardScale',
    side: 'keyboardPosition',
  },
} as const;
const HANDLE = 12;
const GAP = 8;
const MESSAGE = 40;

const board = computed(() => BOARDS[props.board]);
/** Hacia dónde crece: el tirador queda del lado de la hoja. */
const onTop = computed(() => store[board.value.side] === 'top');
const grow = computed(() => (onTop.value ? 1 : -1));
const track = computed(() => store.tracks[store.track]);
const drums = computed(() => track.value?.kind === 'percussion');
const shown = computed(() =>
  props.board === 'neck' ? track.value?.kind === 'stringed' : !drums.value,
);
const message = computed(() => {
  if (shown.value) return '';
  if (!drums.value) return 'Esta pista no tiene cuerdas: se ve en el teclado.';
  // Con los dos paneles abiertos basta con decirlo una vez.
  return props.board === 'keyboard' && store.neck
    ? ''
    : 'La percusión no se muestra en el mástil ni en el teclado.';
});

const scale = computed(() => store[board.value.scale]);
/** Lo que pide el panel. Si no hay tanto espacio, se encoge antes que la hoja. */
const basis = computed(() =>
  shown.value ? `${HANDLE + GAP + board.value.height * scale.value}px` : `${MESSAGE}px`,
);
const setScale = (value: number) =>
  session.setPreferences({ [board.value.scale]: clampScale(value) });

let drag: { y: number; scale: number } | null = null;
function onPointerdown(event: PointerEvent) {
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  drag = { y: event.clientY, scale: scale.value };
}
function onPointermove(event: PointerEvent) {
  if (!drag) return;
  const moved = (event.clientY - drag.y) * grow.value;
  setScale(drag.scale + moved / board.value.height);
}
function onKeydown(event: KeyboardEvent) {
  const direction = { ArrowUp: -1, ArrowDown: 1 }[event.key];
  if (!direction) return;
  event.preventDefault();
  setScale(scale.value + direction * grow.value * 0.1);
}
</script>

<template>
  <section v-if="track && (shown || message)" class="panel" :class="[board.scale, { top: onTop }]" :aria-label="board.label" :style="{ flexBasis: basis }">
    <p v-if="message" class="message">{{ message }}</p>
    <template v-else>
      <div
        class="handle"
        role="separator"
        tabindex="0"
        aria-orientation="horizontal"
        :aria-label="`Tamaño del ${board.name}`"
        :aria-valuenow="Math.round(scale * 100)"
        aria-valuemin="70"
        aria-valuemax="200"
        title="Arrastra para cambiar el tamaño"
        @pointerdown="onPointerdown"
        @pointermove="onPointermove"
        @pointerup="drag = null"
        @pointercancel="drag = null"
        @dblclick="setScale(1)"
        @keydown="onKeydown"
      />
      <NeckView v-if="props.board === 'neck'" :key="track.index" class="board" :track="track" />
      <KeyboardView v-else class="board" :track="track" />
      <p class="message cramped">No hay espacio para el {{ board.name }}: agranda la ventana.</p>
    </template>
  </section>
</template>

<style scoped>
.panel {
  display: flex;
  flex: 0 1 auto;
  flex-direction: column;
  gap: 0.5rem;
  min-height: 2.5rem;
  padding: 0 1rem 0 0.5rem;
  overflow: auto hidden;
  container-type: size;
}

.board {
  flex: 1 1 0;
  min-height: 0;
}

.cramped {
  display: none;
}

/* Más chico que esto no se lee. */
@container (height < 6rem) {
  .neckScale .board,
  .neckScale .handle {
    display: none;
  }

  .neckScale .cramped {
    display: block;
  }
}

@container (height < 4.5rem) {
  .keyboardScale .board,
  .keyboardScale .handle {
    display: none;
  }

  .keyboardScale .cramped {
    display: block;
  }
}

/* El tirador queda del lado de la hoja. */
.top .handle {
  order: 1;
}

.handle {
  position: sticky;
  left: 0;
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

@media (hover: hover) {
  .handle:hover::before {
    background: var(--line);
  }
}

.message {
  padding: 0.5rem 0;
  color: var(--text-dim);
}

@media (max-width: 760px) {
  .panel {
    flex-shrink: 0;
  }
}
</style>
