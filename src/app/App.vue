<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  useTemplateRef,
  watch,
  watchEffect,
} from 'vue';
import { fitsRow, layoutOf } from '../domain/layout';
import { tabName } from '../domain/tabs';
import EditBar from '../features/editor/EditBar.vue';
import SaveNotice from '../features/editor/SaveNotice.vue';
import ExportNotice from '../features/export/ExportNotice.vue';
import { enterPractice } from '../features/home/enterPractice';
import HomeScreen from '../features/home/HomeScreen.vue';
import InstrumentPanel from '../features/instruments/InstrumentPanel.vue';
import SoundPanel from '../features/mixer/SoundPanel.vue';
import SyncDialog from '../features/mixer/SyncDialog.vue';
import NewSongDialog from '../features/new-song/NewSongDialog.vue';
import ScoreView from '../features/score-view/ScoreView.vue';
import AboutDialog from '../features/shell/AboutDialog.vue';
import AppHeader from '../features/shell/AppHeader.vue';
import ErrorNotice from '../features/shell/ErrorNotice.vue';
import ShortcutsDialog from '../features/shell/ShortcutsDialog.vue';
import TabStrip from '../features/tabs/TabStrip.vue';
import TrackList from '../features/tracks/TrackList.vue';
import PracticeBar from '../features/transport/PracticeBar.vue';
import TunerDialog from '../features/tuner/TunerDialog.vue';
import { useSize } from '../ui/useSize';
import { createSession, sessionKey } from './session';
import { installShortcuts } from './shortcuts';
import { useFileDrop } from './useFileDrop';

const session = createSession();
provide(sessionKey, session);
const { store } = session;

const picker = useTemplateRef<HTMLInputElement>('picker');
const root = useTemplateRef<HTMLElement>('root');
const about = useTemplateRef<InstanceType<typeof AboutDialog>>('about');
const creator = useTemplateRef<InstanceType<typeof NewSongDialog>>('creator');
const help = useTemplateRef<InstanceType<typeof ShortcutsDialog>>('help');
/** Los sistemas de los teléfonos no conocen estas extensiones y pueden dejar los archivos sin poder elegirse. */
const accept = matchMedia('(pointer: coarse)').matches
  ? undefined
  : '.gp,.gp3,.gp4,.gp5,.gpx,.musicxml,.mxl,.xml,.mid,.midi,.kar,.tef,.capx,.alphatex';
/** En un teléfono, si están a la vista las pistas y el sonido. */
const mixing = shallowRef(false);
const pickFile = () => picker.value?.click();
const { dragging } = useFileDrop(session.openFile);

const main = useTemplateRef<HTMLElement>('main');
const { width: mainWidth } = useSize(main);
/** El margen de los paneles a los lados. */
const PADDING = 26;

/** Qué va a cada lado de la hoja. */
const boards = computed(() => {
  const layout = layoutOf(store.layout);
  const open = (['neck', 'keyboard'] as const).filter((board) => store.info && store[board]);
  // Sin cuerdas no hay mástil que mostrar: el teclado se queda con toda la fila.
  const row =
    layout.row &&
    open.length === 2 &&
    store.tracks[store.track]?.kind === 'stringed' &&
    fitsRow(mainWidth.value - PADDING);
  const at = (side: 'top' | 'bottom') =>
    row
      ? layout.neck === side
        ? (['both'] as const)
        : []
      : open.filter((board) => layout[board] === side);
  return { top: at('top'), bottom: at('bottom') };
});

function onPick(event: Event) {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) session.openFile(file);
  // Permite volver a elegir el mismo archivo.
  input.value = '';
}

/** El de index.html, que es el que leen los buscadores. */
const siteTitle = document.title;
watchEffect(() => {
  const tab = store.tabs.find((t) => t.id === store.tab);
  document.title = tab ? tabName(tab) : siteTitle;
});

// Antes de que Vue cambie de pantalla, para alcanzar a medir el inicio.
watch(
  () => store.info,
  (info, before) => {
    if (info && !before && root.value) enterPractice(root.value, store.leftHanded);
  },
  { flush: 'pre' },
);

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
  <div ref="root" class="app" :class="{ dragging: dragging && store.info }">
    <input
      ref="picker"
      type="file"
      :accept="accept"
      hidden
      data-testid="file"
      @change="onPick"
    />
    <TabStrip v-if="store.tabs.length > 1" />
    <AppHeader v-if="store.info" v-model:mixing="mixing" data-enter="top" :info="store.info" @open="pickFile" @create="creator?.show()" @help="help?.show()" @about="about?.show()" />
    <NewSongDialog ref="creator" />
    <ShortcutsDialog ref="help" />
    <AboutDialog ref="about" />
    <TunerDialog />
    <SyncDialog />
    <EditBar v-if="store.editing" />
    <SaveNotice />
    <ExportNotice />
    <ErrorNotice v-if="store.error" :message="store.error" @open="pickFile" @close="session.dismissError()" />
    <main class="stage">
      <div v-if="store.info" id="mixer" class="side" :class="{ open: mixing, collapsed: !store.sidebar }" data-enter="side" @keydown.esc="mixing = false">
        <TrackList class="track-area" />
        <SoundPanel />
      </div>
      <div ref="main" class="main">
        <InstrumentPanel v-for="board in boards.top" :key="board" :board="board" class="instrument-area" :class="`${board}-area`" />
        <ScoreView class="sheet-area" />
        <InstrumentPanel v-for="board in boards.bottom" :key="board" :board="board" class="instrument-area" :class="`${board}-area`" />
      </div>
      <HomeScreen
        v-if="!store.info"
        :loading="store.loading"
        :dragging="dragging"
        @open="pickFile"
        @create="creator?.show()"
        @exercise="session.openExercise"
        @help="help?.show()"
        @about="about?.show()"
      />
    </main>
    <PracticeBar v-if="store.info" data-enter="bottom" />
  </div>
</template>

<style scoped>
.app {
  /* Los cortes por ancho van en rem: valen con cualquier tamaño de interfaz. */
  container: app / inline-size;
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
  flex: 0 0 19rem;
  flex-direction: column;
}

.side.collapsed {
  display: none;
}

.main {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

/* La hoja nunca desaparece: antes se encogen los paneles y después se ocultan. */
.main {
  container: main / size;
}

.sheet-area {
  min-height: 11rem;
}

/* Con los dos abiertos, el teclado cede primero. */
@container main (height < 17rem) {
  .main:has(.neck-area) .keyboard-area {
    display: none;
  }
}

/* Sin lugar ni para un mástil mínimo, todo es para la hoja. */
@container main (height < 14rem) {
  .sheet-area {
    min-height: 0;
  }

  .instrument-area {
    display: none;
  }
}

.track-area {
  /* Ocupa lo que sobra: los volúmenes generales quedan al pie. */
  flex: 1;
  min-height: 0;
}

/* Teléfono */
@media (max-width: 760px), (max-height: 430px) {
  .stage {
    min-height: 7rem;
  }

  .sheet-area {
    min-height: 7rem;
  }

  /* Las pistas y el sonido se abren encima de la hoja desde la cabecera. */
  .side {
    display: none;
  }

  .side.open {
    position: absolute;
    inset: 0;
    z-index: 1;
    display: block;
    overflow: auto;
    background: var(--ground);
  }

  .stage:has(.side.open) .main {
    visibility: hidden;
  }
}

/* Acostado no caben la hoja y un mástil: todo es para la hoja. */
@media (max-height: 430px) {
  .stage,
  .sheet-area {
    min-height: 4rem;
  }

  .instrument-area {
    display: none;
  }
}
</style>
