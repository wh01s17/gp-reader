<script setup lang="ts">
import { SplitText } from 'gsap/SplitText';
import { onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue';
import { stepSpeed } from '../../domain/speed';
import { useLibraryStore } from '../../store/library';
import AppLogo from '../../ui/AppLogo.vue';
import { gsap, reducedMotion } from '../../ui/motion';
import SongList from '../library/SongList.vue';
import SettingsMenu from '../settings/SettingsMenu.vue';
import HomeNeck from './HomeNeck.vue';

defineProps<{ loading: boolean; dragging: boolean }>();
defineEmits<{ open: []; exercise: [speed: number]; help: []; about: [] }>();

gsap.registerPlugin(SplitText);
const root = useTemplateRef<HTMLElement>('root');
const library = useLibraryStore();
let motion: gsap.Context | null = null;

/** La velocidad del riff de muestra. El ejercicio se abre con la misma. */
const speed = shallowRef(1);
/** Lo que se lee: al entrar cuenta hasta la velocidad. */
const shown = shallowRef(100);
const playing = shallowRef(!reducedMotion());
/** Hasta que alguien la cambia, un lector de pantalla no debe leer la cuenta. */
const touched = shallowRef(false);
let counting: gsap.core.Tween | null = null;

function countTo(from: number, duration: number) {
  counting?.kill();
  const count = { value: from };
  const apply = () => {
    shown.value = Math.round(count.value);
  };
  counting = gsap.to(count, {
    value: Math.round(speed.value * 100),
    duration: reducedMotion() ? 0 : duration,
    ease: 'power2.out',
    onUpdate: apply,
    onComplete: apply,
  });
}

function nudge(direction: 1 | -1) {
  touched.value = true;
  speed.value = stepSpeed(speed.value, direction);
  countTo(shown.value, 0.25);
}

/** La franja del logo que corresponde a la cuerda se corre y vuelve vibrando. */
function shake(string: number) {
  const band = root.value?.querySelectorAll('.mark .band')[string - 1];
  if (!band || reducedMotion() || entering) return;
  gsap.fromTo(
    band,
    { x: string % 2 ? 1.6 : -1.6 },
    { x: 0, duration: 0.9, ease: 'elastic.out(1, 0.16)', overwrite: true },
  );
}

let entering = false;
onMounted(() => {
  if (reducedMotion() || !root.value) return;
  countTo(25, 1.6);
  entering = true;
  motion = gsap.context(() => {
    // La uñeta se arma franja a franja y las letras entran como cuerdas pulsadas.
    const name = SplitText.create('.name', { type: 'chars', aria: 'none' });
    gsap
      .timeline()
      .from('.bar, .demo', { opacity: 0, duration: 0.4 }, 0)
      .from('.mark .band', { opacity: 0, duration: 0.2, stagger: 0.06 }, 0)
      .from(
        '.mark .band',
        {
          x: (i: number) => (i % 2 ? 26 : -26),
          duration: 0.9,
          ease: 'elastic.out(1, 0.55)',
          stagger: 0.06,
        },
        0,
      )
      .from(name.chars, { opacity: 0, duration: 0.2, stagger: 0.04 }, 0.2)
      .from(
        name.chars,
        { yPercent: 40, duration: 1, ease: 'elastic.out(1, 0.4)', stagger: 0.04 },
        0.2,
      )
      .from(
        '.reveal',
        { opacity: 0, y: 14, duration: 0.45, ease: 'power3.out', stagger: 0.07 },
        0.45,
      )
      .call(() => {
        name.revert();
        entering = false;
      });
  }, root.value);
});
onBeforeUnmount(() => {
  counting?.kill();
  motion?.revert();
});
</script>

<template>
  <section ref="root" class="home" aria-labelledby="home-title">
    <header class="bar">
      <button type="button" data-shortcut="help" @click="$emit('help')">Atajos de teclado</button>
      <button type="button" @click="$emit('about')">Acerca de</button>
      <SettingsMenu />
    </header>
    <div class="content">
      <h1 id="home-title" class="title">
        <AppLogo class="mark" />
        <span class="name">gp-reader</span>
      </h1>
      <p class="purpose reveal">Practica tus tablaturas a la velocidad que quieras.</p>
      <div class="actions reveal">
        <button type="button" class="main" data-shortcut="open" :disabled="loading" @click="$emit('open')">Elegir archivo</button>
        <button type="button" :disabled="loading" @click="$emit('exercise', speed)">Probar con un ejercicio</button>
      </div>
      <p class="hint reveal">
        También puedes soltar aquí un archivo .gp3, .gp4, .gp5, .gpx o .gp. No sale de tu equipo.
      </p>
      <div class="recent">
        <h2 v-if="library.songs.length" class="subtitle">Recientes</h2>
        <SongList row />
      </div>
    </div>
    <HomeNeck class="board" :dragging="dragging" :speed="speed" :playing="playing" @hit="shake" />
    <div class="demo" role="group" aria-label="Velocidad de la muestra">
      <button
        type="button"
        class="step"
        data-shortcut="play"
        :aria-label="playing ? 'Detener la muestra' : 'Mover la muestra'"
        :title="playing ? 'Detener (Espacio)' : 'Mover (Espacio)'"
        @click="playing = !playing"
      >
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <path v-if="playing" d="M7 4v12M13 4v12" />
          <path v-else d="M6 4l10 6-10 6z" fill="currentColor" />
        </svg>
      </button>
      <button type="button" class="step" data-shortcut="slower" aria-label="Más lento" title="Más lento (-)" @click="nudge(-1)">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /></svg>
      </button>
      <span class="speed" data-testid="sample-speed" :aria-live="touched ? 'polite' : 'off'">{{ shown }} %</span>
      <button type="button" class="step" data-shortcut="faster" aria-label="Más rápido" title="Más rápido (+)" @click="nudge(1)">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4v12" /></svg>
      </button>
    </div>
  </section>
</template>

<style scoped>
.home {
  --edge: max(clamp(2.25rem, 6vw, 7rem), (100% - 80rem) / 2);
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden auto;
  background: var(--ground);
}

/* Encima del camino de notas, que pasa por detrás del texto. */
.bar,
.content,
.demo {
  position: relative;
  z-index: 1;
}

.bar {
  display: flex;
  flex: none;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 1.25rem var(--edge) 0;
}

.content {
  display: flex;
  flex: 1 0 auto;
  flex-direction: column;
  justify-content: center;
  padding: 1rem var(--edge) 2rem;
}

.title {
  display: flex;
  align-items: center;
  gap: 0.22em;
  font-size: clamp(3.25rem, 7.4vw, 7rem);
  font-weight: 800;
  letter-spacing: -0.02em;
  line-height: 1;
}

.mark {
  flex: none;
  width: 0.92em;
  /* La uñeta no llena su cuadro: así su borde queda en la línea del texto. */
  margin-left: -0.08em;
}

.name {
  white-space: nowrap;
  /* Centra la x, no la caja: las letras con cola la bajan. */
  translate: 0 -0.06em;
}

.purpose {
  margin-top: 1rem;
  font-size: clamp(1.375rem, 2vw, 1.75rem);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1.5rem;
}

.main:not(:disabled) {
  background: var(--speed);
  color: var(--on-speed);
  font-weight: 700;
}

.hint {
  max-width: 44ch;
  margin-top: 1rem;
  color: var(--text-dim);
}

.recent {
  max-width: 46rem;
}

.subtitle {
  margin: 2rem 0 0.5rem;
  font-size: 1rem;
}

.board {
  flex: none;
  height: clamp(8rem, 20dvh, 11.5rem);
  /* La cejuela queda en la línea del texto; la cuerda al aire se marca afuera. */
  margin: 0 var(--edge) 0 calc(var(--edge) - 32px);
}

.demo {
  display: flex;
  flex: none;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem var(--edge) 1.25rem;
}

.step {
  display: grid;
  place-items: center;
  width: var(--control);
  padding: 0;
}

.step svg {
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.speed {
  min-width: 4.5rem;
  color: var(--speed);
  font-size: var(--large);
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  text-align: center;
}

@media (hover: hover) {
  .main:hover:not(:disabled) {
    background: color-mix(in srgb, var(--speed) 85%, var(--text));
  }
}

/* Sin lugar al lado, el camino necesita el suyo entre el texto y el mástil. */
@media (width < 960px) {
  .board {
    margin-top: 6.5rem;
  }
}

/* En un teléfono no hay teclado que explicar. */
@media (width < 480px) {
  .bar [data-shortcut="help"] {
    display: none;
  }
}
</style>
