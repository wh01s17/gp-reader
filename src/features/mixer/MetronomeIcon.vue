<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue';
import { useSession } from '../../app/session';
import { pulseAt } from '../../domain/metronome';
import { reducedMotion } from '../../ui/motion';

/** Con el metrónomo activo, el péndulo va de lado a lado una vez por pulso. Sonando, cae con el clic. */
const session = useSession();
const { store } = session;
const arm = useTemplateRef<SVGSVGElement>('arm');
/** Apagado queda inclinado, para que se reconozca. El mismo de los estilos. */
const REST = 28;
const ANGLE = 28;
let side = 1;
let turnedAt = 0;
let pulse = '';
let moving: Animation | null = null;

const meterOf = (bar: number) => store.info?.meters[bar] ?? { numerator: 4, denominator: 4 };
const pulseSeconds = (bar: number) =>
  240 / ((store.tempo || 120) * store.speed * meterOf(bar).denominator);

/**
 * Con una animación del navegador: con GSAP, este icono costaba tanto como el resto de la página sonando.
 * `transform` y no `rotate`: en un SVG, Chrome solo le pasa a la tarjeta gráfica el primero.
 */
function rotate(to: number, seconds: number) {
  const el = arm.value;
  if (!el) return null;
  const from = getComputedStyle(el).transform;
  const previous = moving;
  moving = el.animate([{ transform: from }, { transform: `rotate(${to}deg)` }], {
    duration: seconds * 1000,
    // El vaivén de un péndulo.
    easing: 'cubic-bezier(0.37, 0, 0.63, 1)',
    fill: 'forwards',
  });
  previous?.cancel();
  return moving;
}

function swing(seconds: number) {
  const motion = rotate(side * ANGLE, Math.max(0.03, seconds));
  if (!motion) return;
  motion.onfinish = () => {
    turn();
    swing(pulseSeconds(store.bar));
  };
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
  if (store.metronome && !reducedMotion()) swing(pulseSeconds(store.bar));
  else rotate(REST, reducedMotion() ? 0 : 0.3);
}

watch(() => store.metronome, start);
onMounted(() => {
  if (store.metronome) start();
});
onBeforeUnmount(() => {
  stop();
  moving?.cancel();
});
</script>

<template>
  <span class="metronome">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l4 18H5zM6.2 17h11.6" /></svg>
    <svg ref="arm" class="arm" data-testid="pendulum" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 17V6" /></svg>
  </span>
</template>

<style scoped>
.metronome {
  display: grid;
}

.metronome > svg {
  grid-area: 1 / 1;
}

/* Aparte del cuerpo, para que girarlo no obligue a repintar nada. */
.arm {
  transform: rotate(28deg);
  transform-origin: 50% calc(17 / 24 * 100%);
  will-change: transform;
}
</style>
