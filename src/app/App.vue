<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  provide,
  ref,
  useTemplateRef,
  watchEffect,
} from 'vue';
import ScoreView from '../features/score-view/ScoreView.vue';
import TrackList from '../features/tracks/TrackList.vue';
import TransportBar from '../features/transport/TransportBar.vue';
import { createSession, sessionKey } from './session';
import { installShortcuts } from './shortcuts';

const session = createSession();
provide(sessionKey, session);
const { store } = session;

const picker = useTemplateRef<HTMLInputElement>('picker');
const dragDepth = ref(0);
const heading = computed(() => store.info?.title || (store.info ? 'Sin título' : 'gp-reader'));

watchEffect(() => {
  document.title = store.info ? `${heading.value} · gp-reader` : 'gp-reader';
});

function onPick(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) session.open(file);
  // Permite volver a elegir el mismo archivo.
  input.value = '';
}

function onDrop(event: DragEvent) {
  dragDepth.value = 0;
  const file = event.dataTransfer?.files[0];
  if (file) session.open(file);
}

let removeShortcuts = () => {};
onMounted(() => {
  removeShortcuts = installShortcuts(session);
});
onBeforeUnmount(() => {
  removeShortcuts();
  session.dispose();
});
</script>

<template>
  <div
    class="app"
    :class="{ dropping: dragDepth > 0 }"
    @dragenter.prevent="dragDepth++"
    @dragleave="dragDepth--"
    @dragover.prevent
    @drop.prevent="onDrop"
  >
    <header>
      <div class="song">
        <h1>{{ heading }}</h1>
        <p v-if="store.info?.artist">{{ store.info.artist }}</p>
      </div>
      <input
        ref="picker"
        type="file"
        accept=".gp,.gp3,.gp4,.gp5,.gpx,.alphatex"
        hidden
        data-testid="file"
        @change="onPick"
      />
      <button type="button" @click="picker?.click()">Abrir archivo</button>
    </header>

    <p v-if="store.error" class="error" role="alert">
      <span>{{ store.error }}</span>
      <button type="button" @click="store.error = null">Cerrar</button>
    </p>

    <main>
      <TrackList v-if="store.info" />
      <ScoreView />
      <section v-if="!store.info" class="empty">
        <h2>Practica a tu velocidad</h2>
        <p>
          Arrastra aquí un archivo de Guitar Pro o ábrelo desde tu equipo. No se sube a ninguna parte.
        </p>
        <div class="actions">
          <button type="button" class="primary" :disabled="store.loading" @click="picker?.click()">
            Abrir archivo
          </button>
          <button type="button" :disabled="store.loading" @click="session.openExercise()">
            Probar con un ejercicio
          </button>
        </div>
        <p class="formats">.gp3 .gp4 .gp5 .gpx .gp</p>
      </section>
    </main>

    <TransportBar v-if="store.info" />
    <p class="visually-hidden" role="status">{{ store.loading ? 'Abriendo archivo' : '' }}</p>
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  height: 100dvh;
}

.dropping {
  outline: 3px dashed var(--loop);
  outline-offset: -8px;
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.6rem 1rem;
  background: var(--panel);
  border-bottom: 1px solid var(--line);
}

.song {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.75rem;
  min-width: 0;
}

h1 {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 650;
  overflow-wrap: anywhere;
}

header p {
  margin: 0;
  color: var(--muted);
}

header button {
  flex: none;
}

.error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin: 0;
  padding: 0.6rem 1rem;
  border-bottom: 1px solid var(--danger);
  background: #33201d;
}

main {
  position: relative;
  display: flex;
  flex: 1;
  min-height: 0;
}

.empty {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 1rem;
  padding: 2rem clamp(1.5rem, 12vw, 12rem);
  background: var(--ground);
}

.empty h2 {
  margin: 0;
  font-size: clamp(1.8rem, 4vw, 3rem);
  line-height: 1.1;
  text-wrap: balance;
}

.empty p {
  margin: 0;
  max-width: 48ch;
  color: var(--muted);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.primary {
  border-color: var(--speed);
  background: var(--speed);
  color: var(--on-accent);
  font-weight: 650;
}

.primary:hover:not(:disabled) {
  background: #efbd6d;
}

.formats {
  font-size: 0.875rem;
}

@media (max-width: 760px) {
  main {
    flex-direction: column;
  }
}
</style>
