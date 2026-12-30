<script setup lang="ts">
import type { InstrumentIcon } from '../../domain/instruments';

defineProps<{ name: InstrumentIcon }>();
const PATHS: Record<InstrumentIcon, string> = {
  keys: 'M4 5.5h16v13H4zM9.3 5.5V13M14.7 5.5V13M9.3 15.5v3M14.7 15.5v3',
  guitar:
    'M14 10l5.5-5.5M18 3l3 3M14 10c-1.3-1.3-3.4-1.2-4.5.3-.6.8-1.4 1.1-2.5 1.3a4.6 4.6 0 1 0 5.4 5.4c.2-1.1.5-1.9 1.3-2.5 1.5-1.1 1.6-3.2.3-4.5zM9.3 14.7h.01',
  strings:
    'M9 17.5V6.5l10-2v11M9 17.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 15.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  voice: 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21',
  wind: 'M3 12h9c3 0 6-1.5 8-5v10c-2-3.5-5-5-8-5M7 12V8.5M10 12V8.5',
  synth: 'M3 12c1.5-7 4.5-7 6 0s4.5 7 6 0 4.5-7 6 0',
  drum: 'M4 8.5v7c0 2 3.6 3.5 8 3.5s8-1.5 8-3.5v-7M20 8.5c0 1.9-3.6 3.5-8 3.5S4 10.4 4 8.5 7.6 5 12 5s8 1.6 8 3.5z',
};
</script>

<template>
  <svg class="glyph" viewBox="0 0 24 24" aria-hidden="true"><path :d="PATHS[name]" /></svg>
</template>

<style scoped>
.glyph {
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
