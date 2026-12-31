<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';

/** Lo que solo se puede hacer en el pentagrama: alturas y alteraciones. En la batería, subir y bajar de golpe. */
const session = useSession();
const { store } = session;
const edit = computed(() => store.edit);
const stringed = computed(() => store.tracks[edit.value?.cursor.track ?? 0]?.kind === 'stringed');
/** Con el cursor en la tablatura siguen a la vista, para que la hoja no salte de lugar. */
const off = computed(() => edit.value?.cursor.on !== 'staff');
const drums = computed(() => Boolean(edit.value?.drums));
const up = computed(() => {
  if (!edit.value?.hasNote) return 'Subir el cursor';
  return drums.value ? 'Cambiar al golpe de arriba' : 'Subir medio tono';
});
const down = computed(() => {
  if (!edit.value?.hasNote) return 'Bajar el cursor';
  return drums.value ? 'Cambiar al golpe de abajo' : 'Bajar medio tono';
});
const SIGNS = [
  {
    alter: -1,
    name: 'Bemol',
    hint: 'medio tono más grave',
    path: 'M8 2v17c4-1 8-4.5 7-7.5-1-2-5-1-7 2',
  },
  {
    alter: 0,
    name: 'Natural',
    hint: 'sin sostenido ni bemol',
    path: 'M9 2v14l7-2.5M16 22V8l-7 2.5',
  },
  {
    alter: 1,
    name: 'Sostenido',
    hint: 'medio tono más aguda (#)',
    path: 'M9.5 4v17M15 3v17M6.5 10l11.5-3M6.5 17l11.5-3',
  },
] as const;
/** La de la nota escrita o la elegida para la próxima. */
const isOn = (alter: number) => {
  if (off.value) return false;
  return edit.value?.hasNote ? edit.value.spelling?.alter === alter : edit.value?.alter === alter;
};
</script>

<template>
  <div v-if="store.sheetNotation === 'both' && stringed" class="group" role="group" aria-label="Escribir en">
    <button type="button" class="tool" :aria-pressed="edit?.cursor.on === 'tab'" aria-label="Escribir en la tablatura" title="Escribir trastes en la tablatura" @click="session.edit((e) => e.writeOn('tab'))">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4h20M2 9h3m9 0h8M2 15h8m9 0h3M2 20h20" /><path d="M8 6.5h3L9 9c3.5-.6 2.6 3-1 2.5M16 12.5h-3V15c4-1.5 4 3.5 0 2.5" /></svg>
    </button>
    <button type="button" class="tool" :aria-pressed="edit?.cursor.on === 'staff'" aria-label="Escribir en la partitura" title="Escribir notas en la partitura" @click="session.edit((e) => e.writeOn('staff'))">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h20M2 10h20M2 15h20M2 20h20" /><ellipse cx="10" cy="15" rx="3.25" ry="2.5" transform="rotate(-20 10 15)" fill="currentColor" /><path d="M13 14V3" /></svg>
    </button>
  </div>
  <div class="group" role="group" aria-label="Altura">
    <button type="button" class="tool" :disabled="off || edit?.hasNote || !edit?.reachable" aria-label="Escribir nota" title="Escribir la nota donde está el cursor (Enter, u otro clic en el mismo lugar)" @click="session.edit((e) => e.writeHere())">
      <svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="7" cy="18" rx="3.75" ry="2.75" transform="rotate(-20 7 18)" fill="currentColor" /><path d="M10.6 17V3M18 5v8M14 9h8" /></svg>
    </button>
    <button type="button" class="tool" :disabled="off" :aria-label="up" :title="`${up} (${edit?.hasNote ? 'Alt + ' : ''}↑)`" @click="session.edit((e) => e.nudge(-1))">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V4M6 10l6-6 6 6" /></svg>
    </button>
    <button type="button" class="tool" :disabled="off" :aria-label="down" :title="`${down} (${edit?.hasNote ? 'Alt + ' : ''}↓)`" @click="session.edit((e) => e.nudge(1))">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v16M6 14l6 6 6-6" /></svg>
    </button>
    <button v-for="{ alter, name, hint, path } in drums ? [] : SIGNS" :key="alter" type="button" class="tool" :disabled="off" :aria-pressed="isOn(alter)" :aria-label="name" :title="`${name}: ${hint}`" @click="session.edit((e) => e.setAlter(alter))">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="path" /></svg>
    </button>
  </div>
</template>
