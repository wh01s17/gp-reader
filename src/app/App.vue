<script setup lang="ts">
import { onBeforeUnmount, onMounted, provide, useTemplateRef, watchEffect } from 'vue';
import SoundPanel from '../features/mixer/SoundPanel.vue';
import ScoreView from '../features/score-view/ScoreView.vue';
import AppHeader from '../features/shell/AppHeader.vue';
import EmptyState from '../features/shell/EmptyState.vue';
import ErrorNotice from '../features/shell/ErrorNotice.vue';
import TrackList from '../features/tracks/TrackList.vue';
import PracticeBar from '../features/transport/PracticeBar.vue';
import { createSession, sessionKey } from './session';
import { installShortcuts } from './shortcuts';
import { useFileDrop } from './useFileDrop';

const session = createSession();
provide(sessionKey, session);
const { store } = session;

const picker = useTemplateRef<HTMLInputElement>('picker');
const pickFile = () => picker.value?.click();
const { dragging } = useFileDrop((file) => session.open(file));

function onPick(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) session.open(file);
  // Permite volver a elegir el mismo archivo.
  input.value = '';
}

watchEffect(() => {
  document.title = store.info?.title || 'gp-reader';
});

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
  <div class="app" :class="{ dragging }">
    <input
      ref="picker"
      type="file"
      accept=".gp,.gp3,.gp4,.gp5,.gpx,.alphatex"
      hidden
      data-testid="file"
      @change="onPick"
    />
    <AppHeader v-if="store.info" :info="store.info" @open="pickFile" />
    <ErrorNotice v-if="store.error" :message="store.error" @open="pickFile" @close="session.dismissError()" />
    <main class="stage">
      <div v-if="store.info" class="side">
        <TrackList class="list" />
        <SoundPanel />
      </div>
      <ScoreView />
      <EmptyState
        v-if="!store.info"
        :loading="store.loading"
        @open="pickFile"
        @exercise="session.openExercise()"
      />
    </main>
    <PracticeBar v-if="store.info" />
  </div>
</template>

<style scoped>
.app {
  display: flex;
  flex-direction: column;
  height: 100dvh;
}

.dragging {
  outline: 3px solid var(--loop);
  outline-offset: -3px;
}

.stage {
  position: relative;
  display: flex;
  flex: 1;
  min-height: 0;
}

.side {
  display: flex;
  flex: 0 0 15rem;
  flex-direction: column;
}

.list {
  flex: 1;
  min-height: 0;
}

@media (max-width: 760px) {
  /* Si no cabe todo, se desplaza la página: la hoja nunca desaparece. */
  .stage {
    flex-direction: column;
    min-height: 24rem;
  }

  .side {
    display: block;
    flex: none;
    max-height: 9rem;
    overflow: auto;
  }
}
</style>
