<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';

const session = useSession();
const { store } = session;
const viewport = useTemplateRef<HTMLDivElement>('viewport');
const host = useTemplateRef<HTMLDivElement>('host');

onMounted(() => {
  if (host.value && viewport.value) session.mount(host.value, viewport.value);
});
onBeforeUnmount(() => session.unmount());
</script>

<template>
  <div
    ref="viewport"
    class="viewport"
    role="region"
    aria-label="Tablatura"
    :tabindex="store.info ? 0 : -1"
  >
    <div ref="host" class="sheet" />
  </div>
</template>

<style scoped>
.viewport {
  position: relative;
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

.sheet :deep(.at-surface) {
  cursor: pointer;
}

.sheet :deep(.at-cursor-bar) {
  background: rgb(192 202 245 / 8%);
}

.sheet :deep(.at-cursor-beat) {
  width: 2px;
  background: var(--speed);
}

.sheet :deep(.at-selection div) {
  background: rgb(122 162 247 / 20%);
}

.sheet :deep(.at-highlight *) {
  fill: var(--speed);
  stroke: var(--speed);
}
</style>
