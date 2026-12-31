<script setup lang="ts">
/** Los iconos de empezar y del menú Archivo. */
defineProps<{ name: keyof typeof PATHS }>();
const PATHS = {
  open: 'M3 19V6a1 1 0 0 1 1-1h5l2 3h7a1 1 0 0 1 1 1v2M3 19l3-8h16l-3 8z',
  new: 'M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8zM14 3v5h5M12 11v7M8.5 14.5h7',
  exercise:
    'M9 18V5l11-2v13M9 9l11-2M9 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0zM20 16a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0z',
  save: 'M12 3v12M7 10.5l5 5 5-5M4 17v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3',
  print:
    'M7 9V3h10v6M7 17H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-3M7 14h10v7H7z',
  midi: 'M3 5h18v14H3zM9 5v14M15 5v14M7.5 5v7h3V5M13.5 5v7h3V5',
  recording: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM12 14.5a2.5 2.5 0 1 1 0-5 2.5 2.5 0 0 1 0 5z',
  audio: 'M3 10v4M7.5 6v12M12 3v18M16.5 7v10M21 10v4',
};
</script>

<template>
  <svg class="start-icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="PATHS[name]" /></svg>
</template>

<style scoped>
.start-icon {
  flex: none;
  width: 1.25rem;
  height: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}
</style>
