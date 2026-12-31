<script setup lang="ts">
import { computed, useTemplateRef, watch } from 'vue';
import { useSession } from '../../app/session';
import { drumPads, padOf } from '../../domain/drums';
import type { ActiveNote, TrackView } from '../../domain/types';
import { reducedMotion } from '../../ui/motion';
import { useInstrumentView } from './useInstrumentView';

/** Los golpes de la batería: se encienden al sonar y, editando, cada uno se escribe o se quita. */
const props = defineProps<{ track: TrackView }>();
const session = useSession();
const { store } = session;
const root = useTemplateRef<HTMLDivElement>('root');
const view = useInstrumentView();

const rows = computed(() => drumPads(props.track.hits));
const pads = (notes: ActiveNote[]) => new Set(notes.map(({ midi }) => padOf(midi)));
const current = computed(() => pads(view.value.current));
const ahead = computed(() => {
  if (store.noteScope === 'beat') return new Set<number>();
  return pads(store.noteScope === 'bar' ? view.value.bar : view.value.next);
});

// El mismo golpe dos veces seguidas no cambia de color: el parpadeo lo muestra.
watch(
  () => view.value.struck,
  (notes) => {
    if (!store.playing || reducedMotion()) return;
    for (const midi of pads(notes))
      root.value
        ?.querySelector(`[data-midi="${midi}"]`)
        ?.animate([{ transform: 'scale(0.94)' }, { transform: 'none' }], {
          duration: 140,
          easing: 'ease-out',
        });
  },
  { flush: 'post' },
);
</script>

<template>
  <div ref="root" class="pads" role="group" aria-label="Golpes" @mousedown.prevent>
    <div v-for="(row, i) in rows" :key="i" class="row">
      <component
        :is="store.editing ? 'button' : 'div'"
        v-for="{ midi, name, key } in row"
        :key="midi"
        :type="store.editing ? 'button' : undefined"
        class="pad"
        :class="{ current: current.has(midi), ahead: ahead.has(midi) }"
        :data-midi="midi"
        :aria-pressed="store.editing ? current.has(midi) : undefined"
        :title="store.editing ? `Escribe o quita este golpe${key ? ` (${key})` : ''}` : undefined"
        @click="store.editing && session.edit((e) => e.writeHit(midi))"
      >
        {{ name }}
        <kbd v-if="store.editing && key" aria-hidden="true">{{ key }}</kbd>
      </component>
    </div>
  </div>
</template>

<style scoped>
.pads {
  display: flex;
  flex-direction: column;
  gap: 0.375rem;
  height: 100%;
}

.row {
  display: flex;
  flex: 1 1 0;
  gap: 0.375rem;
  min-width: 44rem;
  min-height: 0;
}

.pad {
  position: relative;
  display: flex;
  flex: 1 1 0;
  align-items: center;
  justify-content: center;
  min-width: 0;
  height: auto;
  padding: 0 0.375rem;
  border: 1px solid transparent;
  border-radius: var(--radius);
  background: var(--well);
  color: var(--text-dim);
  font-size: var(--small);
  line-height: 1.15;
  text-align: center;
}

.pad.ahead {
  border-color: var(--line);
  color: var(--text);
}

.pad.current {
  background: var(--speed);
  color: var(--on-speed);
}

kbd {
  position: absolute;
  top: 0.25rem;
  right: 0.375rem;
  font: inherit;
  opacity: 0.75;
}
</style>
