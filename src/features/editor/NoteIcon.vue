<script setup lang="ts">
import type { Duration } from '../../domain/editing';

/** La figura dibujada: cabeza, plica y corchetes. */
const props = defineProps<{ duration: Duration }>();
const flags = Math.max(0, Math.log2(props.duration) - 2);
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <ellipse
      cx="10"
      cy="18"
      :rx="duration === 1 ? 5 : 3.75"
      ry="2.75"
      :transform="duration === 1 ? undefined : 'rotate(-20 10 18)'"
      :fill="duration > 2 ? 'currentColor' : 'none'"
    />
    <path v-if="duration > 1" d="M13.6 17V2.5" />
    <path v-for="i in flags" :key="i" :d="`M13.6 ${-0.5 + i * 3}c0 3 4.5 3 4.5 6.5`" />
  </svg>
</template>
