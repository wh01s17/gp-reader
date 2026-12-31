<script setup lang="ts">
import { useSession } from '../../app/session';
import BarJump from './BarJump.vue';

const session = useSession();
const { store } = session;
</script>

<template>
  <div class="playback" role="group" aria-label="Reproducción">
    <BarJump :key="store.tab ?? undefined" />
    <div class="transport">
      <button type="button" class="edge" aria-label="Volver al inicio" title="Volver al inicio (Inicio)" :disabled="!store.ready" @click="session.toStart()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h2.5v14H4zM20 5v14L9 12z" /></svg>
      </button>
      <button type="button" aria-label="Compás anterior" title="Compás anterior (Ctrl + ←)" :disabled="!store.ready" @click="session.step(-1, true)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14L2 12zM22 5v14l-10-7z" /></svg>
      </button>
      <button
        type="button"
        class="play"
        :aria-label="store.playing ? 'Pausar' : 'Reproducir'"
        title="Reproducir o pausar (Espacio)"
        :disabled="!store.ready"
        @click="session.togglePlay()"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path v-if="store.playing" d="M5 4h5v16H5zM14 4h5v16h-5z" />
          <path v-else d="M6 4.8a1 1 0 0 1 1.5-.87l12.5 7.2a1 1 0 0 1 0 1.74l-12.5 7.2A1 1 0 0 1 6 19.2z" />
        </svg>
      </button>
      <button type="button" class="stop" aria-label="Detener" title="Detener y volver al inicio" :disabled="!store.ready" @click="session.stopPlayback()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="14" height="14" rx="1.5" /></svg>
      </button>
      <button type="button" aria-label="Compás siguiente" title="Compás siguiente (Ctrl + →)" :disabled="!store.ready" @click="session.step(1, true)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5v14l10-7zM12 5v14l10-7z" /></svg>
      </button>
      <button type="button" class="edge" aria-label="Ir al último compás" title="Ir al último compás (Fin)" :disabled="!store.ready" @click="session.toEnd()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.5 5H20v14h-2.5zM4 5v14l11-7z" /></svg>
      </button>
    </div>
  </div>
</template>

<style scoped>
.playback {
  display: grid;
  justify-items: center;
  gap: 0.125rem;
}

.transport {
  display: flex;
  gap: var(--key-gap);
}

.transport button {
  display: grid;
  place-items: center;
  width: var(--control);
  padding: 0;
}

.transport svg {
  width: 1.375rem;
  fill: currentColor;
}

/* Los dos del centro miden lo mismo: con dos botones a cada lado, la fila queda pareja. */
.transport .play,
.transport .stop {
  width: 3.5rem;
}

.play svg {
  width: 1.625rem;
}

.play:not(:disabled) {
  background: var(--text);
  color: var(--on-text);
}

@media (hover: hover) {
  .play:hover:not(:disabled) {
    background: color-mix(in srgb, var(--text) 85%, var(--ground));
  }
}

/* Teléfono: atrás, reproducir, detener y avanzar en la misma fila que la velocidad. */
@media (max-width: 760px), (max-height: 430px) {
  .playback {
    grid-column: span 6;
    grid-template-columns: minmax(0, 1fr);
  }

  .transport {
    display: grid;
    grid-template-columns: 1fr 1.2fr 1.2fr 1fr;
    width: 100%;
    gap: 0.2rem;
  }

  .transport button,
  .transport .play,
  .transport .stop {
    width: 100%;
  }

  .transport .edge {
    display: none;
  }
}

@media (min-width: 600px) and (max-width: 760px), (min-width: 560px) and (max-height: 430px) {
  .playback {
    grid-column: span 4;
  }
}
</style>
