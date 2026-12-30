<script setup lang="ts">
import { computed } from 'vue';
import { keyboardLayout } from '../../domain/keyboard';
import {
  type KeyboardStyle,
  keyboardFinishOf,
  keyboardVariables,
} from '../../domain/keyboardFinish';
import { themeOf } from '../../domain/themes';
import { usePracticeStore } from '../../store/practice';

const props = defineProps<{ id: KeyboardStyle }>();
const store = usePracticeStore();
const colors = computed(() =>
  keyboardVariables(keyboardFinishOf(props.id), themeOf(store.theme).speed),
);
const UNIT = 14;
const keys = keyboardLayout(60, 76)
  .keys.map((key) => ({ ...key, x: key.x * UNIT, width: key.width * UNIT }))
  .sort((a, b) => Number(a.black) - Number(b.black));
/** Un acorde, para ver cómo se marcan las notas. */
const CHORD = [60, 64, 67];
function fill(midi: number, black: boolean): string {
  const at = CHORD.indexOf(midi);
  if (at >= 0) return props.id === 'colors' ? `var(--string-${5 - at * 2})` : 'var(--speed)';
  return black ? 'var(--key-black)' : 'var(--key-white)';
}
</script>

<template>
  <svg class="sample-keys" viewBox="0 0 140 62" preserveAspectRatio="none" :style="colors">
    <template v-for="key in keys" :key="key.midi">
      <rect v-if="!key.black" class="edge" :x="key.x + 0.4" y="0" :width="key.width - 0.8" height="62" />
      <rect :x="key.x + 0.4" y="-3" :width="key.width - 0.8" :height="key.black ? 40 : 61" rx="1.5" :fill="fill(key.midi, key.black)" />
    </template>
  </svg>
</template>

<style scoped>
.sample-keys {
  display: block;
  width: 100%;
  height: 100%;
}

.edge {
  fill: var(--key-edge);
}
</style>
