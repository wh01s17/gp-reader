<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue';
import { useSession } from '../../app/session';
import { pulseAt } from '../../domain/metronome';
import { gsap, reducedMotion } from '../../ui/motion';

/** Con el metrónomo activo, el péndulo va de lado a lado una vez por pulso. Sonando, cae con el clic. */
const session = useSession();
const { store } = session;
const arm = useTemplateRef<SVGPathElement>('arm');
/** Apagado queda inclinado, para que se reconozca. */
const REST = 28;
const ANGLE = 28;
let side = 1;
let turnedAt = 0;
let pulse = '';

const meterOf = (bar: number) => store.info?.meters[bar] ?? { numerator: 4, denominator: 4 };
const pulseSeconds = (bar: number) =>
  240 / ((store.tempo || 120) * store.speed * meterOf(bar).denominator);

function swing(seconds: number) {
  if (!arm.value) return;
  gsap.to(arm.value, {
    rotation: side * ANGLE,
    svgOrigin: '12 17',
    duration: Math.max(0.03, seconds),
    ease: 'sine.inOut',
    overwrite: true,
    onComplete: () => {
      turn();
      swing(pulseSeconds(store.bar));
    },
  });
}

function turn() {
  side = -side;
  turnedAt = performance.now();
}

const stop = session.onPosition(({ tick, barStart, barIndex }) => {
  if (!store.metronome || !store.playing || reducedMotion()) return;
  const { beat, left } = pulseAt(tick, barStart, meterOf(barIndex));
  const now = `${barStart}:${beat}`;
  if (now === pulse) return;
  pulse = now;
  const seconds = pulseSeconds(barIndex);
  // Si ya venía dando la vuelta por su cuenta, solo se ajusta a lo que falta.
  if (performance.now() - turnedAt > seconds * 500) turn();
  swing(seconds * left);
});

function start() {
  if (!arm.value) return;
  if (store.metronome && !reducedMotion()) swing(pulseSeconds(store.bar));
  else
    gsap.to(arm.value, {
      rotation: REST,
      svgOrigin: '12 17',
      duration: reducedMotion() ? 0 : 0.3,
      overwrite: true,
    });
}

watch(() => store.metronome, start);
onMounted(() => {
  if (arm.value) gsap.set(arm.value, { rotation: REST, svgOrigin: '12 17' });
  start();
});
onBeforeUnmount(() => {
  stop();
  if (arm.value) gsap.killTweensOf(arm.value);
});
</script>

<template>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l4 18H5zM6.2 17h11.6" /><path ref="arm" data-testid="pendulum" d="M12 17V6" /></svg>
</template>
