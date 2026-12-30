<script setup lang="ts">
import { computed } from 'vue';
import type { ScoreInfo } from '../../domain/types';
import MoreMenu from '../export/MoreMenu.vue';
import LibraryMenu from '../library/LibraryMenu.vue';
import SettingsMenu from '../settings/SettingsMenu.vue';
import TrackSwitch from '../tracks/TrackSwitch.vue';
import ViewControls from '../view/ViewControls.vue';

const props = defineProps<{ info: ScoreInfo }>();
const credits = computed(() => [props.info.artist, props.info.album].filter(Boolean).join(', '));
const mixing = defineModel<boolean>('mixing', { required: true });
defineEmits<{ open: []; help: []; about: [] }>();
</script>

<template>
  <header class="header">
    <div class="song">
      <h1 class="title" :title="info.title">{{ info.title || 'Sin título' }}</h1>
      <p v-if="credits" class="artist" :title="credits">{{ credits }}</p>
    </div>
    <ViewControls />
    <TrackSwitch v-model:open="mixing" />
    <div class="menus">
      <SettingsMenu />
      <LibraryMenu @pick="$emit('open')" />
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

@media (max-width: 960px) {
  .header {
    flex-wrap: wrap;
  }

  .song {
    flex: 1 0 calc(100% - 10.5rem);
  }

  .menus {
    order: -1;
  }

  .song {
    order: -2;
  }
}

/* Teléfono */
@media (max-width: 760px), (max-height: 430px) {
  .header {
    gap: 0.5rem;
  }
}

/* Acostado cabe todo en una fila. */
@media (min-width: 560px) and (max-height: 430px) {
  .header {
    flex-wrap: nowrap;
    padding-block: 0.25rem;
  }

  .song {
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
