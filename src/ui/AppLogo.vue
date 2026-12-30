<script setup lang="ts">
import { useId } from 'vue';

const id = useId();
const PICK =
  'M16 30c-2.2 0-4.2-2.4-6.6-6.2C6.2 18.9 3 12.7 3 8.6 3 4.2 8.6 2 16 2s13 2.2 13 6.6c0 4.1-3.2 10.3-6.4 15.2C20.2 27.6 18.2 30 16 30Z';
/** Alto de cada franja, más un corte fino. La misma forma está en public/icon.svg. */
const STEP = 28 / 6;
</script>

<template>
  <!-- Una uñeta en seis franjas, una por cuerda. Cada franja se puede mover sola. -->
  <svg class="logo" viewBox="0 0 32 32" aria-hidden="true">
    <clipPath v-for="n in 6" :id="`${id}-${n}`" :key="n">
      <rect x="0" :y="2 + (n - 1) * STEP" width="32" :height="STEP - 0.7" />
    </clipPath>
    <g v-for="n in 6" :key="n" class="band">
      <path :d="PICK" :clip-path="`url(#${id}-${n})`" :fill="`var(--string-${n})`" />
    </g>
  </svg>
</template>

<style scoped>
.logo {
  display: block;
  overflow: visible;
}
</style>
