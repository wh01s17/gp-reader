<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import { clampScale } from '../../storage/preferences';
import KeyboardView from './KeyboardView.vue';
import NeckView from './NeckView.vue';

const session = useSession();
const { store } = session;
const NECK = 170;
const KEYBOARD = 92;
const HANDLE = 12;
const GAP = 8;
const MESSAGE = 40;

const track = computed(() => store.tracks[store.track]);
const drums = computed(() => track.value?.kind === 'percussion');
const showNeck = computed(() => store.neck && track.value?.kind === 'stringed');
const showKeyboard = computed(() => store.keyboard && !drums.value);
const message = computed(() => {
  if (drums.value) return 'La percusión no se muestra en el mástil ni en el teclado.';
  return store.neck && !showNeck.value ? 'Esta pista no tiene cuerdas: se ve en el teclado.' : '';
});

const baseHeight = computed(
  () => (showNeck.value ? NECK : 0) + (showKeyboard.value ? KEYBOARD : 0),
);
/** Lo que pide el panel. Si no hay tanto espacio, se encoge antes que la hoja. */
const basis = computed(() => {
  const boards = [showNeck.value, showKeyboard.value].filter(Boolean).length;
  const drawn = boards ? HANDLE + GAP * boards + baseHeight.value * store.instrumentScale : 0;
  return `${drawn + (message.value ? MESSAGE : 0)}px`;
});
const setScale = (scale: number) => session.setPreferences({ instrumentScale: clampScale(scale) });

let drag: { y: number; scale: number } | null = null;
function onPointerdown(event: PointerEvent) {
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  drag = { y: event.clientY, scale: store.instrumentScale };
}
function onPointermove(event: PointerEvent) {
  if (drag) setScale(drag.scale + (drag.y - event.clientY) / baseHeight.value);
}
function onKeydown(event: KeyboardEvent) {
  const direction = { ArrowUp: 1, ArrowDown: -1 }[event.key];
  if (!direction) return;
  event.preventDefault();
  setScale(store.instrumentScale + direction * 0.1);
}
</script>

<template>
  <section v-if="track" class="panel" :class="{ both: showNeck && showKeyboard }" aria-label="Mástil y teclado" :style="{ flexBasis: basis }">
    <div
      v-if="baseHeight"
      class="handle"
      role="separator"
      tabindex="0"
      aria-orientation="horizontal"
      aria-label="Tamaño del mástil y el teclado"
      :aria-valuenow="Math.round(store.instrumentScale * 100)"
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
    <p v-if="message" class="message">{{ message }}</p>
    <NeckView v-if="showNeck" :key="track.index" class="board" :track="track" :style="{ flexGrow: NECK }" />
    <KeyboardView v-if="showKeyboard" class="board" :track="track" :style="{ flexGrow: KEYBOARD }" />
    <p v-if="baseHeight" class="message cramped">No hay espacio para el mástil o el teclado: agranda la ventana.</p>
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
  .board,
  .handle {
    display: none;
  }

  .board ~ .cramped {
    display: block;
  }
}

@container (height < 11rem) {
  .both .board,
  .both .handle {
    display: none;
  }

  .both .cramped {
    display: block;
  }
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
