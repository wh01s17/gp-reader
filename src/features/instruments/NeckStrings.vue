<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue';
import type { NeckFinish } from '../../domain/neckFinish';
import type { ActiveNote } from '../../domain/types';
import { gsap, reducedMotion } from '../../ui/motion';
import { VibratingString } from '../../ui/VibratingString';
import type { NeckGeometry } from './neckGeometry';
import { stringColor } from './stringColor';

/** Las cuerdas de cualquier mástil. Con `animated` vibran donde se pulsan. */
const props = defineProps<{
  neck: NeckGeometry;
  finish: NeckFinish | null;
  /** Una de cada color, como en el inicio. */
  colored?: boolean;
  animated?: boolean;
  struck?: ActiveNote[];
}>();
const groups = useTemplateRef<SVGGElement[]>('groups');
const rings = useTemplateRef<SVGCircleElement[]>('rings');
let strings: VibratingString[] = [];

const looks = computed(() =>
  Array.from({ length: props.neck.strings }, (_, i) => {
    const string = i + 1;
    const { finish } = props;
    // Un bajo solo tiene entorchadas; una guitarra, desde la que diga su acabado.
    const wound = finish !== null && (props.neck.strings <= 5 || string >= finish.woundFrom);
    return {
      wound,
      color: props.colored
        ? stringColor(string).fill
        : wound
          ? 'var(--neck-wound)'
          : 'var(--neck-plain, var(--line))',
      ring: props.colored ? stringColor(string).fill : 'var(--neck-ring, var(--speed))',
      width: finish ? 1 + string * 0.35 : 0.8 + string * 0.25,
    };
  }),
);

function pluck(string: number, x: number) {
  if (!props.animated) return;
  // Menos que en el inicio: aquí hay que leer las notas mientras vibra.
  const reach = (props.neck.boardHeight / props.neck.strings) * 0.22;
  strings[string - 1]?.release(x, reach, 0.045 + string * 0.006);
}
defineExpose({ pluck });

// Con GSAP y sin pasar por Vue: solo cambia el trazo de las cuerdas que suenan.
watch(
  () => props.struck,
  (notes = []) => {
    if (!props.animated || reducedMotion()) return;
    for (const { string, fret } of notes) {
      const ring = rings.value?.[(string ?? 0) - 1];
      if (string === null || fret === null || !ring) continue;
      const { neck } = props;
      pluck(string, neck.fretX(fret));
      gsap.fromTo(
        ring,
        { attr: { cx: neck.fretX(fret), cy: neck.stringY(string), r: neck.radius }, opacity: 0.9 },
        {
          attr: { r: neck.radius * 2.4 },
          opacity: 0,
          duration: 0.5,
          ease: 'power2.out',
          overwrite: true,
        },
      );
    }
  },
  { flush: 'post' },
);

function clear() {
  for (const string of strings) string.dispose();
  gsap.killTweensOf(rings.value ?? []);
}

/** Los trazos los escribe solo VibratingString, así Vue no los pisa a mitad de una vibración. */
function build() {
  clear();
  strings = (groups.value ?? []).map(
    (group, i) =>
      new VibratingString([...group.querySelectorAll('path')], () => ({
        from: 0,
        to: props.neck.width,
        y: props.neck.stringY(i + 1),
      })),
  );
}
onMounted(build);
watch(looks, async () => {
  await nextTick();
  build();
});
onBeforeUnmount(clear);
</script>

<template>
  <g>
    <g v-for="(look, i) in looks" :key="i" ref="groups" class="string">
      <path :stroke="look.color" :stroke-width="look.width" />
      <path v-if="look.wound" class="winding" :stroke-width="look.width" />
    </g>
    <circle v-for="(look, i) in animated ? looks : []" :key="`r${i}`" ref="rings" class="ring" cx="0" cy="0" r="0" :stroke="look.ring" />
  </g>
</template>

<style scoped>
.string,
.ring {
  fill: none;
  pointer-events: none;
}

.winding {
  stroke: rgb(0 0 0 / 35%);
  stroke-dasharray: 1 2;
}

.ring {
  stroke-width: 2;
  opacity: 0;
}
</style>
