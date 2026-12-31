<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';
import { rangeInSong, rangeName } from '../../domain/tabs';
import type { BarRange } from '../../domain/types';

const props = defineProps<{ range: BarRange; x: number; y: number }>();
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
    <p class="heading" aria-hidden="true">{{ heading }}</p>
    <button type="button" role="menuitem" class="item" @click="run(() => session.openExcerpt(range))">Abrir selección en otra pestaña</button>
    <button type="button" role="menuitem" class="item" :disabled="selected && store.loopOn" @click="run(() => session.setLoop(range.start, range.end))">Repetir selección</button>
    <button type="button" role="menuitem" class="item" :disabled="!selected" @click="run(session.clearSelection)">Quitar selección</button>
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
  display: block;
  width: 100%;
  background: none;
  text-align: left;
}
</style>
