<script setup lang="ts">
import { computed, nextTick, shallowRef, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';
import { meterName } from '../../domain/metronome';
import {
  canSwing,
  type NewSong,
  newSong,
  STYLE_IDS,
  STYLES,
  type StyleId,
  type Suggested,
  withStyle,
} from '../../domain/newSong';
import AppDialog from '../../ui/AppDialog.vue';
import ChoiceGroup from '../../ui/ChoiceGroup.vue';
import KeyStep from './KeyStep.vue';
import RhythmStep from './RhythmStep.vue';

/** Guía para empezar una canción: el estilo propone lo demás, y todo se puede cambiar. */
const session = useSession();
const dialog = useTemplateRef<InstanceType<typeof AppDialog>>('dialog');
const page = useTemplateRef<HTMLElement>('page');
const STEPS = ['Estilo', 'Ritmo', 'Tono e instrumentos'];
const step = shallowRef(0);
const song = shallowRef<NewSong>(newSong());
/** Lo elegido a mano: cambiar de estilo ya no lo toca. */
const chosen = new Set<Suggested>();

const styles = STYLE_IDS.map((id) => [id, STYLES[id].name] as const);
const style = computed({
  get: () => song.value.style,
  set: (id: StyleId) => {
    song.value = withStyle(song.value, id, chosen);
  },
});

function change(part: Partial<NewSong>) {
  for (const key of Object.keys(part)) chosen.add(key as Suggested);
  song.value = { ...song.value, ...part };
}

const summary = computed(() => {
  const { meter, tempo, swing, bars } = song.value;
  const feel = !canSwing(meter) || swing === 'none' ? 'sin swing' : 'con swing';
  return `${meterName(meter)}, ${tempo} BPM, ${feel}, ${bars} compases`;
});

async function goTo(index: number) {
  step.value = index;
  await nextTick();
  // El foco pasa al paso nuevo, para seguir con Tab o con un lector de pantalla.
  page.value?.focus();
}

async function create() {
  const ready = song.value;
  dialog.value?.close();
  await session.createSong(ready);
  if (session.store.error) return;
  song.value = newSong();
  chosen.clear();
  step.value = 0;
}

defineExpose({ show: () => dialog.value?.show() });
</script>

<template>
  <AppDialog ref="dialog" title="Canción nueva" width="38rem">
    <form class="guide" @submit.prevent="step < STEPS.length - 1 ? goTo(step + 1) : create()">
      <ol class="steps">
        <li v-for="(name, i) in STEPS" :key="name">
          <button type="button" class="tab" :class="{ on: i === step }" :aria-current="i === step ? 'step' : undefined" @click="goTo(i)">{{ i + 1 }}. {{ name }}</button>
        </li>
      </ol>
      <div ref="page" class="page" role="group" tabindex="-1" :aria-label="STEPS[step]">
        <template v-if="step === 0">
          <div class="names">
            <label class="field">
              <span class="caption">Título</span>
              <input class="text" :value="song.title" maxlength="120" placeholder="Sin título" @input="change({ title: ($event.target as HTMLInputElement).value })" />
            </label>
            <label class="field">
              <span class="caption">Autor</span>
              <input class="text" :value="song.artist" maxlength="120" @input="change({ artist: ($event.target as HTMLInputElement).value })" />
            </label>
          </div>
          <ChoiceGroup v-model="style" class="styles" legend="Estilo de música" :options="styles" columns />
        </template>
        <RhythmStep v-else-if="step === 1" :song="song" @change="change" />
        <KeyStep v-else :song="song" @change="change" />
      </div>
      <p class="summary" role="status">{{ STYLES[song.style].name }}: {{ summary }}</p>
      <div class="actions">
        <button v-if="step" type="button" @click="goTo(step - 1)">Anterior</button>
        <button v-if="step < STEPS.length - 1" type="submit">Siguiente</button>
        <button :type="step < STEPS.length - 1 ? 'button' : 'submit'" class="create" @click="step < STEPS.length - 1 && create()">Empezar a escribir</button>
      </div>
    </form>
  </AppDialog>
</template>

<style scoped>
.guide {
  display: grid;
  gap: 1.25rem;
}

.steps {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
  margin: 0;
  padding: 0;
  list-style: none;
}

.tab.on {
  background: var(--text);
  color: var(--on-text);
}

.page {
  /* Los tres pasos miden parecido: los botones de abajo no saltan. */
  align-content: start;
  display: grid;
  gap: 1.25rem;
  min-height: 24rem;
}

.page:focus {
  outline: none;
}

.names {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.field {
  display: grid;
  gap: 0.25rem;
}

.caption {
  color: var(--text-dim);
  font-size: var(--small);
}

.text {
  width: 100%;
  min-width: 0;
  height: var(--control);
  padding: 0 0.625rem;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--well);
}

.styles :deep(.columns) {
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
}

.summary {
  color: var(--text-dim);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.create {
  margin-inline-start: auto;
  background: var(--speed);
  color: var(--on-speed);
  font-weight: 700;
}

@media (hover: hover) {
  .create:hover:not(:disabled) {
    background: color-mix(in srgb, var(--speed) 85%, var(--text));
  }
}

@media (width < 480px) {
  .create {
    flex: 1 0 100%;
  }
}
</style>
