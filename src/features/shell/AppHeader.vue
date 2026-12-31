<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import { missingIn } from '../../domain/editing';
import { rangeName } from '../../domain/tabs';
import type { ScoreInfo } from '../../domain/types';
import MoreMenu from '../export/MoreMenu.vue';
import LibraryMenu from '../library/LibraryMenu.vue';
import SettingsMenu from '../settings/SettingsMenu.vue';
import TrackSwitch from '../tracks/TrackSwitch.vue';
import ViewControls from '../view/ViewControls.vue';

const props = defineProps<{ info: ScoreInfo }>();
const session = useSession();
const { store } = session;
const sidebarLabel = computed(() =>
  store.sidebar ? 'Ocultar panel de pistas y sonido' : 'Mostrar panel de pistas y sonido',
);
const credits = computed(() => [props.info.artist, props.info.album].filter(Boolean).join(', '));
const excerpt = computed(() => store.tabs.find((tab) => tab.id === store.tab)?.range);
/** Fuera de la edición, lo que quedó por corregir. */
const wrong = computed(() => {
  const [first] = store.wrongBars;
  const count = new Set(store.wrongBars.map(({ bar }) => bar)).size;
  if (!first || store.editing) return null;
  const text =
    count > 1 ? `${count} compases por corregir` : `Compás ${first.bar + 1}: ${missingIn(first)}`;
  return { first, text };
});
const mixing = defineModel<boolean>('mixing', { required: true });
defineEmits<{ open: []; create: []; help: []; about: [] }>();
</script>

<template>
  <header class="header">
    <div class="identity">
      <button
        class="sidebar"
        type="button"
        aria-controls="mixer"
        :aria-expanded="store.sidebar"
        :aria-label="sidebarLabel"
        :title="sidebarLabel"
        @click="session.setPreferences({ sidebar: !store.sidebar })"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="M9 4v16" />
          <path :d="store.sidebar ? 'm17 9-3 3 3 3' : 'm14 9 3 3-3 3'" />
        </svg>
      </button>
      <div class="song">
        <h1 class="title" :title="info.title">{{ info.title || 'Sin título' }}</h1>
        <p v-if="store.edited" class="edited">Editada</p>
        <button v-if="wrong" type="button" class="wrong" title="Ir a ese compás para corregirlo" @click="session.fixBar(wrong.first)">{{ wrong.text }}</button>
        <p v-if="excerpt" class="excerpt">{{ rangeName(excerpt) }}</p>
        <p v-if="credits" class="artist" :title="credits">{{ credits }}</p>
      </div>
    </div>
    <ViewControls />
    <TrackSwitch v-model:open="mixing" />
    <button
      type="button"
      class="editing"
      :disabled="!store.songId"
      :aria-pressed="store.editing"
      :title="store.songId ? 'Escribir y cambiar notas (Mayús + E)' : 'Los fragmentos no se editan: abre la canción completa'"
      @click="session.setEditing(!store.editing)"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 1-5L16 4l4 4L9 19zM13 7l4 4" /></svg>
      Editar
    </button>
    <div class="menus">
      <SettingsMenu />
      <LibraryMenu @pick="$emit('open')" @create="$emit('create')" />
      <MoreMenu @help="$emit('help')" @about="$emit('about')" />
    </div>
  </header>
</template>

<style scoped>
.header {
  display: flex;
  align-items: center;
  gap: 0.5rem 1.5rem;
  padding: 0.5rem 1rem;
}

.identity {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
}

.sidebar {
  display: grid;
  flex: none;
  place-items: center;
  width: var(--control);
  padding: 0;
}

.sidebar svg,
.editing svg {
  width: 1.375rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linejoin: round;
  stroke-linecap: round;
}

.editing {
  display: flex;
  flex: none;
  align-items: center;
  gap: 0.5rem;
}

.editing svg {
  width: 1.25rem;
}

.wrong {
  height: auto;
  padding: 0;
  background: none;
  color: var(--danger);
  font-size: var(--small);
  font-weight: 700;
  text-align: start;
  text-decoration: underline;
}

.edited {
  color: var(--text-dim);
  font-size: var(--small);
}

.song {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.75rem;
  flex: 1;
  min-width: 0;
}

.title {
  font-size: var(--large);
  font-weight: 700;
  line-height: 1.2;
}

.title,
.excerpt,
.artist {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.artist {
  color: var(--text-dim);
}

.menus {
  display: flex;
  flex: none;
  gap: 0.25rem;
}

@container app (width < 62.75rem) {
  .header {
    flex-wrap: wrap;
  }

  .identity {
    flex: 1 0 calc(100% - 10.5rem);
    order: -2;
  }

  .menus {
    order: -1;
  }
}

/* Teléfono */
@media (max-width: 760px), (max-height: 430px) {
  .sidebar {
    display: none;
  }

  .header {
    gap: 0.5rem;
  }

  /* En un fragmento importa más de qué compases es. */
  .excerpt + .artist {
    display: none;
  }
}

/* Acostado cabe todo en una fila. */
@media (min-width: 560px) and (max-height: 430px) {
  .header {
    flex-wrap: nowrap;
    padding-block: 0.25rem;
  }

  .identity {
    flex: 1 1 5rem;
  }

  .menus {
    order: 1;
  }
}

@media (max-width: 680px) and (max-height: 430px) {
  .header {
    padding-inline: 0.5rem;
    gap: 0.25rem;
  }

  .artist {
    display: none;
  }
}
</style>
