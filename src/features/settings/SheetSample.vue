<script setup lang="ts">
import { computed } from 'vue';
import {
  MUSIC_FONT_INFO,
  type MusicFont,
  TAB_DIGIT_INFO,
  type TabDigits,
} from '../../domain/sheetStyle';

/** Un trozo de partitura con esa tipografía, o de tablatura con esos números. */
const props = defineProps<{ font?: MusicFont; digits?: TabDigits }>();
const music = computed(() => props.font && `"${MUSIC_FONT_INFO[props.font].family}"`);
const tab = computed(() => props.digits && TAB_DIGIT_INFO[props.digits]);
/** Clave de sol, silencio de negra y cabeza de negra, según SMuFL. No todas traen la negra con su plica. */
const [CLEF, REST, HEAD] = ['\uE050', '\uE4E5', '\uE0A4'];
</script>

<template>
  <!-- En SMuFL, el tamaño de la letra son cuatro espacios del pentagrama. -->
  <svg v-if="music" class="sheet" viewBox="0 0 88 52">
    <path v-for="i in 5" :key="i" class="line" :d="`M0 ${6 + i * 7}h88`" />
    <g :style="{ fontFamily: music }" font-size="28">
      <text x="6" y="34">{{ CLEF }}</text>
      <text x="38" y="27">{{ REST }}</text>
      <text x="62" y="34">{{ HEAD }}</text>
      <path class="stem" d="M69.6 33v-22" />
    </g>
  </svg>
  <svg v-else-if="tab" class="sheet" viewBox="0 0 88 52">
    <path v-for="i in 3" :key="i" class="line" :d="`M0 ${-4 + i * 15}h88`" />
    <g :style="{ fontFamily: tab.family }" :font-size="tab.size * 1.25" :font-weight="tab.bold ? 700 : 400" text-anchor="middle">
      <template v-for="[fret, x, y] in [['5', 16, 26], ['7', 38, 11], ['12', 66, 41]] as const" :key="fret">
        <rect class="gap" :x="x - 6 * fret.length - 1" :y="y - 4" :width="12 * fret.length + 2" height="8" />
        <text :x="x" :y="y" dominant-baseline="central">{{ fret }}</text>
      </template>
    </g>
  </svg>
</template>

<style scoped>
.sheet {
  display: block;
  width: 100%;
  height: 100%;
  background: var(--ground);
}

.sheet text {
  fill: var(--text);
}

.line {
  stroke: var(--line);
}

.stem {
  stroke: var(--text);
}

.gap {
  fill: var(--ground);
}
</style>
