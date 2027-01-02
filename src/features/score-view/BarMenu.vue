<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';
import { beatsText } from '../../domain/editing';
import { rangeInSong, rangeName } from '../../domain/tabs';
import type { BarPlace, BarRange } from '../../domain/types';

const props = defineProps<{ range: BarRange; x: number; y: number; at: BarPlace }>();
const session = useSession();
const { store } = session;
const menu = useTemplateRef<HTMLElement>('menu');

const heading = computed(() => {
  const part = store.tabs.find((tab) => tab.id === store.tab)?.range ?? null;
  const own = rangeName(props.range);
  // En un fragmento la hoja numera desde 1: se aclara de dónde salen.
  return part
    ? `${own} (${rangeName(rangeInSong(props.range, part)).toLowerCase()} de la canción)`
    : own;
});
const selected = computed(
  () => store.loop?.start === props.range.start && store.loop.end === props.range.end,
);

const many = computed(() => store.tracks.length > 1);
const part = computed(() => (many.value ? store.tracks[props.at.track]?.name : ''));
/** Un fragmento es solo para practicar. */
const canEdit = computed(() => Boolean(store.songId));
const canPaste = computed(
  () => canEdit.value && Boolean(store.clip) && (!store.edit || Boolean(store.edit.clip?.fits)),
);
/** «3 tiempos», si hay elegidos. */
const beats = computed(() => beatsText(store.edit?.chosen ?? 0));
const bars = computed(() => (props.range.end > props.range.start ? 'compases' : 'compás'));

const before = document.activeElement;
function close(returnFocus = true) {
  if (returnFocus && before instanceof HTMLElement) before.focus({ preventScroll: true });
  session.closeBarMenu();
}
function run(action: () => void) {
  close();
  action();
}

const items = () => [
  ...(menu.value?.querySelectorAll<HTMLElement>('[role=menuitem]:not(:disabled)') ?? []),
];
function onKeydown(event: KeyboardEvent) {
  // Los atajos de la aplicación no actúan con el menú abierto.
  event.stopPropagation();
  const all = items();
  const index = all.indexOf(document.activeElement as HTMLElement);
  const target = {
    ArrowDown: all[(index + 1) % all.length],
    ArrowUp: all.at(index - 1),
    Home: all[0],
    End: all.at(-1),
  }[event.key];
  if (target) target.focus();
  else if (event.key === 'Escape' || event.key === 'Tab') close();
  else return;
  event.preventDefault();
}
const onOutside = (event: Event) => {
  if (!menu.value?.contains(event.target as Node)) close(false);
};
const onResize = () => close(false);

onMounted(() => {
  const el = menu.value;
  if (!el) return;
  // «manual»: con «auto», soltar el botón derecho lo cerraría enseguida en Linux y Mac.
  el.showPopover();
  const { width, height } = el.getBoundingClientRect();
  el.style.left = `${Math.max(8, Math.min(props.x, innerWidth - width - 8))}px`;
  el.style.top = `${Math.max(8, Math.min(props.y, innerHeight - height - 8))}px`;
  items()[0]?.focus({ preventScroll: true });
  window.addEventListener('pointerdown', onOutside, true);
  window.addEventListener('wheel', onOutside, { capture: true, passive: true });
  window.addEventListener('resize', onResize);
});
onBeforeUnmount(() => {
  window.removeEventListener('pointerdown', onOutside, true);
  window.removeEventListener('wheel', onOutside, true);
  window.removeEventListener('resize', onResize);
});
</script>

<template>
  <div ref="menu" popover="manual" class="menu" role="menu" :aria-label="heading" @keydown="onKeydown" @contextmenu.prevent>
    <p class="heading" aria-hidden="true">{{ heading }}<template v-if="part">, {{ part }}</template></p>
    <template v-if="beats">
      <button type="button" role="menuitem" class="item" @click="run(() => session.copyBars())">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 8h11v12H9zM15 8V4H4v12h5" /></svg>
        <span>Copiar {{ beats }}</span><kbd aria-hidden="true">Ctrl + C</kbd>
      </button>
      <button type="button" role="menuitem" class="item" title="Los copia y deja silencios" @click="run(() => session.copyBars({ cut: true }))">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="18" r="2.75" /><circle cx="18" cy="18" r="2.75" /><path d="M7.5 15.5 17 3M16.5 15.5 7 3" /></svg>
        <span>Cortar {{ beats }}</span><kbd aria-hidden="true">Ctrl + X</kbd>
      </button>
      <hr class="line" />
    </template>
    <button type="button" role="menuitem" class="item" :disabled="!canEdit" title="Con sus notas, silencios, efectos y dinámica" @click="run(() => session.copyBars({}, props))">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 8h11v12H9zM15 8V4H4v12h5" /></svg>
      <span>Copiar {{ bars }}</span><kbd v-if="store.editing && !beats" aria-hidden="true">Ctrl + C</kbd>
    </button>
    <button v-if="many" type="button" role="menuitem" class="item" :disabled="!canEdit" @click="run(() => session.copyBars({ all: true }, props))">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16M4 10h16M4 15h16M4 20h16M4 5v15M20 5v15" /></svg>
      <span>Copiar en todos los instrumentos</span>
    </button>
    <button type="button" role="menuitem" class="item" :disabled="!canEdit" title="Los copia y los deja vacíos" @click="run(() => session.copyBars({ cut: true }, props))">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="18" r="2.75" /><circle cx="18" cy="18" r="2.75" /><path d="M7.5 15.5 17 3M16.5 15.5 7 3" /></svg>
      <span>Cortar {{ bars }}</span><kbd v-if="store.editing && !beats" aria-hidden="true">Ctrl + X</kbd>
    </button>
    <button type="button" role="menuitem" class="item" :disabled="!canPaste" title="Reemplaza lo que haya desde este compás" @click="run(() => session.pasteBars(false, props))">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5H5v16h14V5h-3M8 3h8v4H8zM12 10.5v7m-3-3 3 3 3-3" /></svg>
      <span>Pegar encima</span><kbd v-if="store.editing" aria-hidden="true">Ctrl + V</kbd>
    </button>
    <button type="button" role="menuitem" class="item" :disabled="!canPaste" title="Agrega compases antes de este y corre los demás" @click="run(() => session.pasteBars(true, props))">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5H5v16h14V5h-3M8 3h8v4H8zM12 10.5v7M8.5 14h7" /></svg>
      <span>Pegar en compases nuevos</span>
    </button>
    <p v-if="store.clip" class="clip">Copiado: {{ store.clip }}</p>
    <hr class="line" />
    <button type="button" role="menuitem" class="item" @click="run(() => session.openExcerpt(range))">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20V8h7l2-3h9v15zM12 11v6m-3-3h6" /></svg>
      <span>Abrir selección en otra pestaña</span>
    </button>
    <button type="button" role="menuitem" class="item" :disabled="selected && store.loopOn" @click="run(selected ? session.toggleLoop : () => session.setLoop(range.start, range.end))">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11V9a4 4 0 0 1 4-4h12m-3-3 3 3-3 3M21 13v2a4 4 0 0 1-4 4H5m3 3-3-3 3-3" /></svg>
      <span>Repetir selección</span>
    </button>
    <button type="button" role="menuitem" class="item" :disabled="!selected" @click="run(session.clearSelection)">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
      <span>Quitar selección</span>
    </button>
  </div>
</template>

<style scoped>
.menu {
  inset: 0 auto auto 0;
  max-width: calc(100vw - 1rem);
  margin: 0;
  padding: 0.5rem;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--ground);
  color: var(--text);
}

.heading {
  padding: 0.25rem 0.75rem 0.5rem;
  color: var(--text-dim);
  font-size: var(--small);
}

.item {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  width: 100%;
  background: none;
  text-align: start;
}

.item svg {
  flex: none;
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.item kbd {
  margin-inline-start: auto;
  padding-inline-start: 1.5rem;
  color: var(--text-dim);
  font: inherit;
  font-size: var(--small);
}

.item:disabled kbd {
  color: inherit;
}

.clip {
  margin: 0;
  padding: 0.25rem 0.75rem;
  color: var(--text-dim);
  font-size: var(--small);
}

.line {
  margin: 0.375rem 0.75rem;
  border: 0;
  border-top: 1px solid var(--surface-hover);
}

@media (pointer: coarse) {
  .item kbd {
    display: none;
  }
}
</style>
