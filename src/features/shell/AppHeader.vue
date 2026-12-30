<script setup lang="ts">
import { computed } from 'vue';
import type { ScoreInfo } from '../../domain/types';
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
    <button type="button" class="open" aria-label="Abrir archivo" title="Abrir archivo" @click="$emit('open')">
      <svg class="icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 18V6a1 1 0 0 1 1-1h5l2 2.5h7a1 1 0 0 1 1 1V11M3 18l3-7h15.5l-3 7.4a1 1 0 0 1-.9.6H4a1 1 0 0 1-1-1z" />
      </svg>
    </button>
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

.open {
  display: grid;
  flex: none;
  place-items: center;
  width: var(--control);
  padding: 0;
}

@media (max-width: 960px) {
  .header {
    flex-wrap: wrap;
  }

  .song {
    flex: 1 0 calc(100% - 5rem);
  }

  .open {
    order: -1;
  }

  .song {
    order: -2;
  }
}

.icon {
  width: 1.5rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linejoin: round;
}
</style>
