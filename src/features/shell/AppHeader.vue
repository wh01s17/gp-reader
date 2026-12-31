<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import { missingIn } from '../../domain/editing';
import FileMenu from '../library/FileMenu.vue';
import SettingsMenu from '../settings/SettingsMenu.vue';
import TrackSwitch from '../tracks/TrackSwitch.vue';
import ViewControls from '../view/ViewControls.vue';

const session = useSession();
const { store } = session;
const sidebarLabel = computed(() =>
  store.sidebar ? 'Ocultar panel de pistas y sonido' : 'Mostrar panel de pistas y sonido',
);
/** Fuera de la edición, lo que quedó por corregir. */
const wrong = computed(() => {
  const [first] = store.wrongBars;
  const count = new Set(store.wrongBars.map(({ bar }) => bar)).size;
  if (!first || store.editing) return null;
  const text =
    count > 1 ? `${count} compases por corregir` : `Compás ${first.bar + 1}: ${missingIn(first)}`;
  return { first, text };
});
/** Un teléfono acostado no tiene alto para una fila con una sola pestaña: el nombre va aquí. */
const alone = computed(() => (store.tabs.length === 1 ? store.tabs[0] : null));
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
      <FileMenu @pick="$emit('open')" @create="$emit('create')" />
      <div class="song">
        <!-- A la vista está en su pestaña. -->
        <h1 class="title" :class="{ alone }" :title="store.songTitle">{{ store.songTitle }}</h1>
        <p v-if="store.edited" class="edited">Editada</p>
        <button v-if="wrong" type="button" class="wrong" title="Ir a ese compás para corregirlo" @click="session.fixBar(wrong.first)">{{ wrong.text }}</button>
        <p v-if="alone?.credits" class="artist" :title="alone.credits">{{ alone.credits }}</p>
      </div>
    </div>
    <ViewControls class="view" />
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
    <div class="settings"><SettingsMenu foot @help="$emit('help')" @about="$emit('about')" /></div>
  </header>
</template>

<style scoped>
.header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
}

.identity {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.25rem;
  min-width: 0;
}

.sidebar {
  display: grid;
  flex: none;
  place-items: center;
  width: var(--control);
  padding: 0;
}

/* Como los menús: lo relleno es lo que cambia la hoja. */
.sidebar:not(:hover) {
  background: none;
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
  margin-inline-start: 1rem;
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
  position: relative;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.75rem;
  flex: 1;
  min-width: 0;
  margin-inline: 0.75rem;
}

/* Para lectores de pantalla. */
.title {
  position: absolute;
  width: 1px;
  height: 1px;
  clip-path: inset(50%);
}

/* En dos filas: la canción y sus menús arriba, la vista abajo. */
@container app (width < 82rem) {
  .header {
    flex-wrap: wrap;
  }

  .identity {
    flex: 1 1 24rem;
  }

  .view {
    flex: 1 0 100%;
    order: 1;
  }
}

/* Teléfono */
@media (max-width: 760px), (max-height: 430px) {
  .sidebar,
  .header :deep(.word) {
    display: none;
  }

  .identity {
    flex: 1 0 5rem;
  }

  .song {
    margin-inline: 0.25rem;
  }

  .settings,
  .editing {
    order: -1;
  }

  .identity {
    order: -2;
  }

  .view {
    flex: 1 0 100%;
    order: 0;
  }

  .editing {
    margin: 0;
  }
}

.artist {
  display: none;
}

@media (max-height: 430px) {
  .title.alone {
    position: static;
    width: auto;
    height: auto;
    clip-path: none;
    font-size: 1.125rem;
    font-weight: 700;
    line-height: 1.2;
  }

  .title.alone,
  .artist {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

@media (min-width: 681px) and (max-height: 430px) {
  .artist {
    display: block;
    flex-basis: 100%;
    color: var(--text-dim);
    font-size: var(--small);
    line-height: 1.2;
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

  .view {
    flex: none;
  }

  .settings,
  .editing {
    order: 1;
  }
}

@media (max-width: 680px) and (max-height: 430px) {
  .header {
    padding-inline: 0.5rem;
    gap: 0.25rem;
  }
}
</style>
