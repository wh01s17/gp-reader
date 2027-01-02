<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import NumberField from '../../ui/NumberField.vue';

const session = useSession();
const { store } = session;
const bars = computed(() => store.info?.barCount ?? 1);
const first = computed(() => (store.loop?.start ?? store.bar) + 1);
const last = computed(() => (store.loop?.end ?? store.bar) + 1);

const setFirst = (bar: number) => session.setLoop(bar - 1, Math.max(bar, last.value) - 1);
const setLast = (bar: number) => session.setLoop(Math.min(bar, first.value) - 1, bar - 1);

function openMenu(event: MouseEvent) {
  const { left, top } = (event.currentTarget as HTMLElement).getBoundingClientRect();
  session.openBarMenu(left, top);
}
</script>

<template>
  <div class="loop" :class="{ on: store.loopOn }" role="group" aria-label="Bucle">
    <div class="switch">
    <button type="button" class="mode" :aria-pressed="store.loopOn" title="Bucle (L). Arrastra de una nota a otra para repetir ese tramo." @click="session.toggleLoop()">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 11V9a4 4 0 0 1 4-4h12m-3-3 3 3-3 3M21 13v2a4 4 0 0 1-4 4H5m3 3-3-3 3-3" />
      </svg>
      Bucle
    </button>
    <button type="button" class="more" aria-haspopup="menu" aria-label="Opciones de la selección" title="Opciones de la selección" @click="openMenu">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.5v.01M12 12v.01M12 18.5v.01" /></svg>
    </button>
    </div>
    <NumberField class="bound" caption="Del compás" label="Primer compás del bucle" :value="first" :min="1" :max="bars" @commit="setFirst" />
    <NumberField class="bound" caption="Al compás" label="Último compás del bucle" :value="last" :min="1" :max="bars" @commit="setLast" />
  </div>
</template>

<style scoped>
.loop {
  --field-width: clamp(3.75rem, 5vw, 4.75rem);
  display: flex;
  align-items: end;
  gap: var(--key-gap);
}

.switch {
  display: flex;
  gap: 2px;
}

.mode {
  flex: 1;
}

.more {
  display: grid;
  flex: none;
  place-items: center;
  width: 1.75rem;
  padding: 0;
}

.more svg {
  width: 1.25rem;
  stroke: currentColor;
  stroke-width: 3;
  stroke-linecap: round;
}

.mode[aria-pressed="true"] {
  background: var(--loop);
  color: var(--on-loop);
}

/* Teléfono: los campos se ven al encenderlo, bajo los dos botones. */
@media (max-width: 760px), (max-height: 430px) {
  .loop {
    display: contents;
  }

  .switch {
    grid-column: span 6;
    order: 1;
  }

  .bound {
    --field-width: 100%;
    display: none;
    grid-column: span 6;
    order: 2;
  }

  .loop.on .bound {
    display: grid;
  }
}

@media (min-width: 600px) and (max-width: 760px), (min-width: 560px) and (max-height: 430px) {
  .switch {
    grid-column: span 2;
  }

  .bound {
    grid-column: span 2;
  }
}
</style>
