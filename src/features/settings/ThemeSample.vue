<script setup lang="ts">
import { computed } from 'vue';
import { type ThemeId, themeOf } from '../../domain/themes';

const props = defineProps<{ id: ThemeId }>();
const theme = computed(() => themeOf(props.id));
/** Traste marcado en cada cuerda: un trozo de tablatura. */
const NOTES = [70, 52, 34, 16];
</script>

<template>
  <svg class="theme" viewBox="0 0 100 44" preserveAspectRatio="xMidYMid slice">
    <rect width="100" height="44" :fill="theme.ground" />
    <rect width="100" height="9" :fill="theme.surface" />
    <rect x="5" y="3" width="26" height="3" rx="1.5" :fill="theme.text" />
    <rect x="82" y="2" width="13" height="5" rx="1.5" :fill="theme.speed" />
    <g v-for="(x, i) in NOTES" :key="i">
      <path :d="`M5 ${15 + i * 7.5}H95`" :stroke="theme.line" stroke-width="0.8" />
      <circle :cx="x" :cy="15 + i * 7.5" r="3.2" :fill="theme.strings[i]" />
    </g>
    <path d="M84 11.5v30" :stroke="theme.speed" stroke-width="1.5" />
  </svg>
</template>

<style scoped>
.theme {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
