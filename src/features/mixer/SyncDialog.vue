<script setup lang="ts">
import { computed, onBeforeUnmount, shallowRef, useTemplateRef, watch } from 'vue';
import { useSession } from '../../app/session';
import { momentText, pointsFrom, shifted } from '../../domain/recording';
import type { PlayedBar } from '../../domain/types';
import AppDialog from '../../ui/AppDialog.vue';
import NumberField from '../../ui/NumberField.vue';

/** Marcar dónde empieza cada compás de la grabación, escuchándola. */
const session = useSession();
const { store, recording } = session;
const dialog = useTemplateRef<InstanceType<typeof AppDialog>>('dialog');
const audio = useTemplateRef<HTMLAudioElement>('audio');

const url = shallowRef<string | null>(null);
const playing = shallowRef(false);
/** En qué milisegundo empieza cada compás, en el orden en que suenan. */
const marks = shallowRef<number[]>([]);
const nudge = shallowRef(0);
let played: PlayedBar[] = [];
const next = computed(() => played[marks.value.length]);
const last = computed(() => marks.value.at(-1));
const changed = computed(() => marks.value.length > 0 || nudge.value !== 0);

function drop(): void {
  if (url.value) URL.revokeObjectURL(url.value);
  url.value = null;
}
watch(
  () => store.syncing,
  (syncing) => {
    if (!syncing) return dialog.value?.close();
    session.pause();
    played = session.playedBars();
    marks.value = [];
    nudge.value = 0;
    drop();
    const sound = recording.sound();
    if (sound) url.value = URL.createObjectURL(sound);
    dialog.value?.show();
  },
);
onBeforeUnmount(drop);

function add(): void {
  const ms = (audio.value?.currentTime ?? 0) * 1000;
  // Dos seguidas en el mismo instante no pueden ser dos compases.
  if (audio.value && next.value && ms > (last.value ?? -1)) marks.value = [...marks.value, ms];
}
/** Sonando, Espacio marca esté donde esté el foco: recién pulsado el botón de reproducir, la pausaría. */
function onSpace(event: KeyboardEvent): void {
  if (!playing.value) return;
  event.preventDefault();
  if (event.type === 'keydown' && !event.repeat) add();
}
/** Vuelve un poco antes de la que se quita, para marcarla de nuevo. */
function back(): void {
  const from = marks.value.at(-1) ?? 0;
  marks.value = marks.value.slice(0, -1);
  if (audio.value) audio.value.currentTime = Math.max(0, from / 1000 - 3);
}
function save(): void {
  const points = marks.value.length ? pointsFrom(marks.value, played) : recording.points();
  void recording.sync(shifted(points, nudge.value));
  dialog.value?.close();
}
function onClosed(): void {
  audio.value?.pause();
  store.syncing = false;
  drop();
}
</script>

<template>
  <AppDialog ref="dialog" title="Sincronizar la grabación" width="30rem" @closed="onClosed">
    <div class="sync" @keydown.space.capture="onSpace" @keyup.space.capture="onSpace">
      <p>Reprodúcela y toca el botón, o la barra espaciadora, justo cuando empieza cada compás. Si el tempo es parejo bastan el primero y uno de más adelante, sin saltarte ninguno entre medio.</p>
      <audio v-if="url" ref="audio" :src="url" controls @play="playing = true" @pause="playing = false" />
      <button type="button" class="mark" :disabled="!next" @pointerdown.prevent="add" @click="$event.detail === 0 && add()">
        {{ next ? `Empieza el compás ${next.barIndex + 1}` : 'Todos marcados' }}
      </button>
      <div class="line">
        <p class="count" role="status">{{ last === undefined ? 'Ninguno marcado' : `${marks.length} ${marks.length === 1 ? 'marcado' : 'marcados'}, el último en ${momentText(last)}` }}</p>
        <button type="button" :disabled="!marks.length" @click="back">Borrar la última marca</button>
      </div>
      <div class="line">
        <p class="count">Mueve todas las marcas juntas. Con un número negativo, la hoja se adelanta.</p>
        <NumberField label="Mover todas las marcas, en milisegundos" caption="Mover" unit="ms" :value="nudge" :min="-2000" :max="2000" @commit="nudge = $event" />
      </div>
      <button type="button" class="save" :disabled="!changed" @click="save">Guardar sincronía</button>
    </div>
  </AppDialog>
</template>

<style scoped>
.sync {
  display: grid;
  gap: 1rem;
}

audio {
  width: 100%;
}

.line {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.line > * {
  flex: none;
}

.line > .count {
  flex: 1;
}

.mark {
  height: 4rem;
  font-weight: 700;
}

.save:not(:disabled) {
  background: var(--text);
  color: var(--on-text);
}

.count {
  color: var(--text-dim);
  font-size: var(--small);
}
</style>
