<script setup lang="ts">
import { useSession } from '../../app/session';
import ScaleMenu from '../instruments/ScaleMenu.vue';
import OrchestraButton from './OrchestraButton.vue';
import { useSheetView } from './useSheetView';

const session = useSession();
const { store } = session;
const { stringed, tab, score, toggle, toggleBoard } = useSheetView();
</script>

<template>
  <div class="view">
    <div class="group" role="group" aria-label="Notación">
      <button type="button" :disabled="!stringed" :aria-pressed="tab" title="Mostrar la tablatura" @click="toggle('tab')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2 4h20M2 9h3m9 0h8M2 15h8m9 0h3M2 20h20" />
          <path d="M8 6.5h3L9 9c3.5-.6 2.6 3-1 2.5M16 12.5h-3V15c4-1.5 4 3.5 0 2.5" />
        </svg>
        <span class="text">Tablatura</span>
      </button>
      <button type="button" :disabled="!stringed" :aria-pressed="score" title="Mostrar la partitura (P)" @click="toggle('score')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8 17.5V5l12-2v12.5M8 9l12-2" />
          <ellipse cx="5.5" cy="18" rx="2.75" ry="2.25" fill="currentColor" />
          <ellipse cx="17.5" cy="16" rx="2.75" ry="2.25" fill="currentColor" />
        </svg>
        <span class="text">Partitura</span>
      </button>
      <OrchestraButton class="orchestra" />
    </div>
    <div class="group boards" role="group" aria-label="Instrumentos">
      <button type="button" :aria-pressed="store.neck" title="Mostrar el mástil (F)" @click="toggleBoard('neck')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M2 5h20v14H2zM8 5v14M16 5v14M2 9h20M2 15h20" />
          <circle cx="12" cy="12" r="1.25" fill="currentColor" stroke="none" />
        </svg>
        <span class="text">Mástil</span>
      </button>
      <button type="button" :aria-pressed="store.keyboard" title="Mostrar el teclado (K)" @click="toggleBoard('keyboard')">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2" y="4" width="20" height="16" rx="2" />
          <path d="M7 13v7m5-16v16m5-7v7" />
          <path fill="currentColor" stroke="none" d="M5 4h4v10H5zM15 4h4v10h-4z" />
        </svg>
        <span class="text">Teclado</span>
      </button>
      <ScaleMenu />
      <button type="button" class="chord" :aria-pressed="store.chord" title="Mostrar el acorde que suena (A)" @click="session.toggleChord()">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 4h16M4 4v17M12 4v17M20 4v17M4 12.5h16" />
          <g fill="currentColor"><circle cx="12" cy="8.25" r="1.75" /><circle cx="4" cy="16.75" r="1.75" /></g>
        </svg>
        <span class="text">Acorde</span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.view {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
}

/* Un solo bloque por tema: lo elegido se marca adentro. */
.group {
  display: flex;
  gap: 2px;
  padding: 2px;
  border-radius: 6px;
  background: var(--surface);
}

.group > button,
.group > :deep(.trigger) {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  height: calc(var(--control) - 4px);
  padding: 0 0.625rem;
  background: none;
}

.group > button:not(:disabled),
.group > :deep(.trigger) {
  color: var(--text-dim);
}

.group > button[aria-pressed="true"],
.group > :deep(.trigger.on) {
  background: var(--ground);
  box-shadow: inset 0 -2px var(--text);
  color: var(--text);
}

@media (hover: hover) {
  .group > button:hover:not(:disabled, [aria-pressed="true"]),
  .group > :deep(.trigger:hover:not(.on)) {
    background: var(--surface-hover);
    color: var(--text);
  }
}

svg {
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.75;
}

/* Teléfono */
@media (max-width: 760px), (max-height: 430px) {
  /* Está sobre la lista de instrumentos. */
  .group > .orchestra {
    display: none;
  }

  .view {
    flex: 1 0 auto;
    gap: 0.5rem;
  }

  .group {
    flex: 1 0 auto;
  }

  .group > button,
  .group > :deep(.trigger) {
    flex: 1 0 auto;
    padding: 0 0.5rem;
  }
}

@media (max-width: 459px), (max-width: 680px) and (max-height: 430px) {
  .group > button,
  .group > :deep(.trigger) {
    flex-direction: column;
    gap: 0.125rem;
    padding: 0 0.25rem;
    font-size: var(--small);
    line-height: 1;
  }

  svg,
  .group > :deep(.trigger svg) {
    width: 1.125rem;
  }
}

/* No caben más: Acorde está en el menú de Escala. */
@media (max-width: 459px) {
  .group > .chord {
    display: none;
  }
}

/* Acostado no caben la hoja y un mástil. */
@media (max-height: 430px) {
  .view {
    flex: none;
  }

  .boards {
    display: none;
  }
}
</style>
