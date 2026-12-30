<script setup lang="ts">
import { computed } from 'vue';
import { type LayoutId, layoutOf } from '../../domain/layout';

const props = defineProps<{ id: LayoutId }>();

/** Dónde queda cada cosa en una ventana de 100 × 44. */
const boxes = computed(() => {
  const { neck, keyboard, row } = layoutOf(props.id);
  if (row) {
    const y = neck === 'top' ? 3 : 29;
    const neckBox = { x: 3, y, width: 55, height: 12 };
    return {
      neck: neckBox,
      keys: { x: 61, y, width: 36, height: 12 },
      sheet: neck === 'top' ? 19 : 5,
    };
  }
  const full = { x: 3, width: 94, height: 9 };
  if (neck !== keyboard) {
    const [neckY, keysY] = neck === 'top' ? [3, 32] : [32, 3];
    return { neck: { ...full, y: neckY }, keys: { ...full, y: keysY }, sheet: 16 };
  }
  const y = neck === 'top' ? 3 : 21;
  return { neck: { ...full, y }, keys: { ...full, y: y + 11 }, sheet: neck === 'top' ? 26 : 4 };
});
const keys = computed(() => Array.from({ length: Math.round(boxes.value.keys.width / 5) }));
</script>

<template>
  <svg class="layout" viewBox="0 0 100 44" preserveAspectRatio="none">
    <rect class="neck" v-bind="boxes.neck" />
    <path v-for="n in 3" :key="`s${n}`" class="string" :d="`M${boxes.neck.x} ${boxes.neck.y + (boxes.neck.height * n) / 4}h${boxes.neck.width}`" />
    <circle class="dot" :cx="boxes.neck.x + boxes.neck.width * 0.4" :cy="boxes.neck.y + boxes.neck.height / 2" r="2" />
    <rect class="keys" v-bind="boxes.keys" />
    <path v-for="(_, i) in keys" :key="`k${i}`" class="black" :d="`M${boxes.keys.x + 5 * (i + 0.9)} ${boxes.keys.y}v${boxes.keys.height * 0.6}`" />
    <path v-for="n in 3" :key="`l${n}`" class="line" :d="`M3 ${boxes.sheet + n * 3.4}h94`" />
  </svg>
</template>

<style scoped>
.layout {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--ground);
}

.neck {
  fill: var(--surface-hover);
}

.string {
  stroke: var(--text-dim);
  stroke-width: 0.6;
}

.dot {
  fill: var(--speed);
}

.keys {
  fill: var(--key-white);
  stroke: var(--key-line);
  stroke-width: 0.5;
}

.black {
  stroke: var(--key-black);
  stroke-width: 2;
}

.line {
  stroke: var(--line);
  stroke-width: 0.8;
}
</style>
