<script setup lang="ts">
import { SplitText } from 'gsap/SplitText';
import { onBeforeUnmount, onMounted, shallowRef, useTemplateRef } from 'vue';
import { stepSpeed } from '../../domain/speed';
import { useLibraryStore } from '../../store/library';
import AppLogo from '../../ui/AppLogo.vue';
import { gsap, reducedMotion } from '../../ui/motion';
import StartIcon from '../../ui/StartIcon.vue';
import SongList from '../library/SongList.vue';
import SettingsMenu from '../settings/SettingsMenu.vue';
import HomeNeck from './HomeNeck.vue';

defineProps<{ loading: boolean; dragging: boolean }>();
defineEmits<{ open: []; create: []; exercise: [speed: number]; help: []; about: [] }>();

gsap.registerPlugin(SplitText);
const root = useTemplateRef<HTMLElement>('root');
const library = useLibraryStore();
const allSongs = shallowRef(false);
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
        <span class="name">GP Reader</span>
      </h1>
      <p class="purpose reveal">Practica tablaturas a tu velocidad y escribe las tuyas.</p>
      <div class="actions reveal">
        <button type="button" class="main" data-shortcut="open" :disabled="loading" @click="$emit('open')"><StartIcon name="open" />Elegir archivo</button>
        <button type="button" :disabled="loading" @click="$emit('create')" title="Canción nueva"><StartIcon name="new" />Nueva</button>
        <button type="button" :disabled="loading" @click="$emit('exercise', speed)"><StartIcon name="exercise" />Probar con un ejercicio</button>
      </div>
      <p class="hint reveal">
        <span class="drop">Puedes soltar aquí un archivo de </span>Guitar Pro, MusicXML, MIDI, TablEdit o Capella.
      </p>
      <div class="recent">
        <div v-if="library.songs.length" class="heading">
          <h2 class="subtitle">Recientes</h2>
          <button v-if="library.songs.length > 6" type="button" class="all" :aria-expanded="allSongs" @click="allSongs = !allSongs">{{ allSongs ? 'Ver menos' : `Ver todas (${library.songs.length})` }}</button>
        </div>
        <SongList cards :all="allSongs" />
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
  font-size: clamp(min(3.25rem, 14.5vw), 7.4vw, 7rem);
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

.actions > button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.main:not(:disabled) {
  background: var(--speed);
  color: var(--on-speed);
  font-weight: 700;
}

.hint {
  max-width: 60ch;
  text-wrap: balance;
  margin-top: 1rem;
  color: var(--text-dim);
}

.recent {
  max-width: 46rem;
}

.heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: var(--control);
  margin: 1.25rem 0 0.25rem;
}

.subtitle {
  font-size: 1rem;
}

.all {
  background: none;
  color: var(--text-dim);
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

/* Sin lugar al lado, el camino usa todo lo que quede entre el texto y el mástil. */
@media (width < 960px) and (min-height: 431px) {
  .content {
    flex: none;
    margin-bottom: clamp(5rem, 16dvh, 9rem);
    padding-bottom: 0;
  }

  .board {
    height: clamp(7rem, 20dvh, 11.5rem);
    margin-top: auto;
  }
}

/* Portátil con pantalla baja: dos filas de recientes caben sin desplazarse. */
@media (431px <= height < 780px) and (width >= 960px) {
  .content {
    padding-block: 0 1rem;
  }

  .purpose {
    margin-top: 0.75rem;
  }

  .actions {
    margin-top: 1rem;
  }

  .hint {
    margin-top: 0.75rem;
  }

  .heading {
    margin-top: 0.5rem;
  }
}

/* Con el dedo no se sueltan archivos. */
@media (pointer: coarse) {
  .drop,
  .all {
    display: none;
  }

  .heading {
    min-height: 0;
    margin-bottom: 0.5rem;
  }
}

/* En un teléfono no hay teclado que explicar. */
@media (width < 480px) {
  .bar [data-shortcut="help"] {
    display: none;
  }

  .bar {
    padding-top: 0.75rem;
  }

  /* A la derecha basta menos margen: a la izquierda lo pide la cuerda al aire. */
  .actions {
    margin-right: calc(1rem - var(--edge));
  }

  .actions > button {
    padding: 0 0.5rem;
  }

  .purpose {
    margin-top: 0.75rem;
    font-size: 1.25rem;
  }
}

/* Teléfono acostado: una sola pantalla, sin la muestra de velocidad. */
@media (max-height: 430px) {
  .bar {
    position: absolute;
    inset: 0 0 auto;
    pointer-events: none;
    padding-top: 0.75rem;
  }

  .bar > * {
    pointer-events: auto;
  }

  .bar [data-shortcut="help"],
  .demo {
    display: none;
  }

  .content {
    padding-block: 0.75rem;
  }

  .title {
    font-size: 2.75rem;
  }

  .purpose {
    margin-top: 0.5rem;
    font-size: 1.25rem;
  }

  .actions {
    margin-top: 0.75rem;
  }

  .hint {
    margin-top: 0.5rem;
  }

  .board {
    height: min(7.5rem, 35dvh);
    margin-bottom: 0.5rem;
  }
}
</style>
