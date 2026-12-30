<script setup lang="ts">
import { computed } from 'vue';
import type { ScoreInfo } from '../../domain/types';
import LibraryMenu from '../library/LibraryMenu.vue';
import ViewControls from '../view/ViewControls.vue';

const props = defineProps<{ info: ScoreInfo }>();
const credits = computed(() => [props.info.artist, props.info.album].filter(Boolean).join(', '));
defineEmits<{ open: [] }>();
</script>

<template>
  <header class="header">
    <div class="song">
      <h1 class="title">{{ info.title || 'Sin título' }}</h1>
      <p v-if="credits" class="artist">{{ credits }}</p>
    </div>
    <ViewControls />
    <LibraryMenu @pick="$emit('open')" />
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
  overflow-wrap: anywhere;
}

.artist {
  color: var(--text-dim);
}


@media (max-width: 960px) {
  .header {
    flex-wrap: wrap;
  }

  .song {
    flex: 1 0 calc(100% - 5rem);
  }

  .header :deep(.open) {
    order: -1;
  }

  .song {
    order: -2;
  }
}
</style>
