<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';
import BarMenu from './BarMenu.vue';

const session = useSession();
const { store } = session;
const viewport = useTemplateRef<HTMLDivElement>('viewport');
const host = useTemplateRef<HTMLDivElement>('host');

onMounted(() => {
  if (host.value && viewport.value) session.mount(host.value, viewport.value);
});
onBeforeUnmount(() => session.unmount());

/** Si el usuario mueve la hoja mientras suena, dejamos de arrastrarlo de vuelta al cursor. */
function onManualScroll() {
  const el = viewport.value;
  if (!store.playing || !el) return;
  if (el.scrollHeight > el.clientHeight || el.scrollWidth > el.clientWidth)
    session.setFollowing(false);
}
function onWheel(event: WheelEvent) {
  const el = viewport.value;
  // Con todo en una línea, la rueda recorre la canción hacia los lados.
  if (el && store.singleLine && !event.deltaX && el.scrollHeight <= el.clientHeight)
    el.scrollLeft += event.deltaY;
  onManualScroll();
}
function onPointerdown(event: PointerEvent) {
  const el = viewport.value;
  if (!el || event.target !== el) return;
  if (event.offsetX >= el.clientWidth || event.offsetY >= el.clientHeight) onManualScroll();
}

/** Clic derecho o dedo mantenido sobre un compás, o la tecla de menú con la hoja enfocada. */
function onContextmenu(event: MouseEvent) {
  if (!store.info) return;
  const { clientX, clientY } = event;
  const pointed = event.button === 2 || (event as PointerEvent).pointerType === 'touch';
  const bar = pointed ? session.barFromPoint(clientX, clientY) : undefined;
  // Fuera de los compases queda el menú del navegador.
  if (bar === null) return;
  event.preventDefault();
  session.openBarMenu(clientX, clientY, bar);
}
</script>

<template>
  <div class="score">
  <div
    ref="viewport"
    class="viewport"
    role="region"
    aria-label="Tablatura"
    :tabindex="store.info ? 0 : -1"
    @wheel.passive="onWheel"
    @touchmove.passive="onManualScroll"
    @pointerdown="onPointerdown"
    @contextmenu="onContextmenu"
  >
    <div ref="host" class="sheet" :class="{ writing: store.editing && !store.playing }" />
  </div>
  <button v-if="store.playing && !store.following" type="button" class="follow" @click="session.setFollowing(true)">Volver al cursor</button>
  <BarMenu v-if="store.barMenu" v-bind="store.barMenu" />
  </div>
</template>

<style scoped>
.score {
  position: relative;
  display: flex;
  flex: 1;
  min-width: 0;
  min-height: 0;
}

.follow {
  position: absolute;
  bottom: 1rem;
  left: 50%;
  background: var(--text);
  color: var(--on-text);
  translate: -50%;
}

@media (hover: hover) {
  .follow:hover:not(:disabled) {
    background: color-mix(in srgb, var(--text) 85%, var(--ground));
  }
}

.viewport {
  position: relative;
  /* Los cursores de alphaTab usan z-index altos: que no tapen el botón. */
  isolation: isolate;
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow: auto;
  scrollbar-gutter: stable;
}

.viewport:focus-visible {
  outline-offset: -3px;
}

.sheet {
  padding: 1rem 0.5rem 3rem;
  user-select: none;
}

/* Teléfono */
@media (max-width: 760px), (max-height: 430px) {
  .sheet {
    padding: 0 0.5rem 2rem;
  }
}

.sheet :deep(.at-surface) {
  cursor: pointer;
}

.sheet :deep(.at-cursor-bar) {
  background: color-mix(in srgb, var(--text) 8%, transparent);
}

.sheet :deep(.at-cursor-beat) {
  width: 2px;
  background: var(--speed);
}

.sheet :deep(.edit-layer) {
  position: absolute;
  inset: 0;
  z-index: 1001;
  pointer-events: none;
}

.sheet :deep(.edit-layer > *) {
  position: absolute;
}

.sheet :deep(.edit-cursor) {
  scroll-margin: 5rem 3rem;
  border: 2px solid var(--speed);
  border-radius: 3px;
}

/* Dónde caería la nota. Sobre una escrita, la rodea y se ve a través. */
.sheet :deep(.edit-cursor.on-staff) {
  border-width: 1px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--speed) 70%, transparent);
  transform: rotate(-18deg);
}

.sheet :deep(.edit-ledger) {
  border-top: 1px solid var(--speed);
}

.sheet :deep(.edit-chosen) {
  border-radius: 3px;
  background: color-mix(in srgb, var(--speed) 22%, transparent);
}

.sheet :deep(.edit-line) {
  border-left: 1px dashed var(--speed);
}

/* En pausa manda el cursor de escribir: dos a la vez confunden. */
.writing :deep(.at-cursors) {
  opacity: 0;
}

/* Más música o menos de la que cabe en el compás. */
.sheet :deep(.edit-wrong) {
  border-bottom: 3px solid var(--danger);
  background: color-mix(in srgb, var(--danger) 20%, transparent);
}

.sheet :deep(.edit-wrong span) {
  position: absolute;
  top: 100%;
  left: 0;
  margin-top: 4px;
  color: var(--danger);
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
}

.sheet :deep(.at-selection div) {
  background: color-mix(in srgb, var(--loop) 20%, transparent);
}

.sheet :deep(.at-highlight *) {
  fill: var(--speed);
  stroke: var(--speed);
}
</style>
