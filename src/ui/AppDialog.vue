<script setup lang="ts">
import { useId, useTemplateRef } from 'vue';
import { gsap, reducedMotion } from './motion';

defineProps<{ title: string; width: string }>();
const emit = defineEmits<{ shown: []; closed: [] }>();
const id = useId();
const dialog = useTemplateRef<HTMLDialogElement>('dialog');
const body = useTemplateRef<HTMLElement>('body');

function show() {
  if (!dialog.value || dialog.value.open) return;
  dialog.value.showModal();
  emit('shown');
  if (reducedMotion()) return;
  gsap
    .timeline()
    .from(dialog.value, {
      opacity: 0,
      y: 28,
      duration: 0.35,
      ease: 'power3.out',
      clearProps: 'opacity,transform',
    })
    .from(
      body.value?.children ?? [],
      {
        opacity: 0,
        y: 14,
        duration: 0.35,
        ease: 'power3.out',
        stagger: 0.05,
        clearProps: 'opacity,transform',
      },
      0.08,
    );
}
defineExpose({ show, close: () => dialog.value?.close() });
</script>

<template>
  <dialog ref="dialog" class="dialog" :style="{ '--width': width }" :aria-labelledby="id" closedby="any" @close="emit('closed')">
    <header class="head">
      <h2 :id="id" class="heading">{{ title }}</h2>
      <button type="button" autofocus @click="dialog?.close()">Cerrar</button>
    </header>
    <div ref="body"><slot /></div>
  </dialog>
</template>

<style scoped>
.dialog {
  width: min(var(--width), calc(100vw - 2rem));
  max-height: calc(100dvh - 2rem);
  padding: 1.25rem 1.5rem 1.5rem;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--ground);
  color: var(--text);
}

.dialog::backdrop {
  background: rgb(0 0 0 / 50%);
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
}

.heading {
  font-size: var(--large);
}
</style>
