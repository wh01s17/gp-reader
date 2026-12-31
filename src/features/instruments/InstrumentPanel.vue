<script setup lang="ts">
import { computed, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';
import { DIVIDER, layoutOf, splitRow } from '../../domain/layout';
import { heardTrack } from '../../domain/transpose';
import { clampScale, DEFAULT_PREFERENCES } from '../../storage/preferences';
import ResizeHandle from '../../ui/ResizeHandle.vue';
import { uiScale } from '../../ui/uiScale';
import { useSize } from '../../ui/useSize';
import ChordCard from './ChordCard.vue';
import DrumPads from './DrumPads.vue';
import KeyboardView from './KeyboardView.vue';
import NeckView from './NeckView.vue';

/** El mástil, el teclado o los dos en una fila, con su tamaño y su lado de la hoja. En la batería, sus golpes. */
const props = defineProps<{ board: 'neck' | 'keyboard' | 'both' }>();
const session = useSession();
const { store } = session;
const BOARDS = {
  neck: { name: 'mástil', label: 'Mástil', height: 170, scale: 'neckScale' },
  keyboard: {
    name: 'teclado',
    label: 'Teclado',
    height: 92,
    scale: 'keyboardScale',
  },
  // En una fila comparten el alto del mástil.
  both: { name: 'mástil y el teclado', label: 'Mástil y teclado', height: 170, scale: 'neckScale' },
} as const;
const HANDLE = 12;
const GAP = 8;
const MESSAGE = 40;

const board = computed(() => BOARDS[props.board]);
/** Hacia dónde crece: el tirador queda del lado de la hoja. */
const onTop = computed(() => {
  const layout = layoutOf(store.layout);
  return (props.board === 'keyboard' ? layout.keyboard : layout.neck) === 'top';
});
const grow = computed(() => (onTop.value ? 1 : -1));
/** Con la altura que se oye: los trastes son los escritos. */
const track = computed(() => {
  const written = store.tracks[store.track];
  return written && heardTrack(written, session.transposeOf(store.track));
});
const drums = computed(() => track.value?.kind === 'percussion');
const shown = computed(() =>
  // Con los dos paneles abiertos, los golpes van una sola vez.
  drums.value
    ? props.board !== 'keyboard' || !store.neck
    : props.board !== 'neck' || track.value?.kind === 'stringed',
);
/** Una sola vez: junto al mástil, que tiene alto para la digitación, o junto al teclado si no hay. */
const chord = computed(
  () =>
    !drums.value &&
    store.chord &&
    (props.board !== 'keyboard' || !store.neck || track.value?.kind !== 'stringed'),
);
const message = computed(() => {
  if (shown.value || drums.value) return '';
  return 'Esta pista no tiene cuerdas: se ve en el teclado.';
});

const of = computed(() => (drums.value ? 'de la batería' : `del ${board.value.name}`));
const scale = computed(() => store[board.value.scale]);
/** Lo que pide el panel. Si no hay tanto espacio, se encoge antes que la hoja. */
const basis = computed(() =>
  shown.value ? `${HANDLE + GAP + board.value.height * scale.value * uiScale()}px` : `${MESSAGE}px`,
);
const setScale = (value: number) =>
  session.setPreferences({ [board.value.scale]: clampScale(value) });

let before = 1;
const onDrag = (distance: number) =>
  setScale(before + (distance * grow.value) / (board.value.height * uiScale()));

const row = useTemplateRef<HTMLDivElement>('row');
const { width } = useSize(row);
const split = computed(() =>
  width.value ? splitRow(store.rowSplit, width.value) : store.rowSplit,
);
const setSplit = (share: number) =>
  session.setPreferences({ rowSplit: splitRow(share, width.value) });
let splitBefore = 0;
</script>

<template>
  <section v-if="track && (shown || message)" class="panel" :class="[board.scale, { top: onTop }]" :aria-label="drums ? 'Batería' : board.label" :style="{ flexBasis: basis }">
    <p v-if="message" class="message">{{ message }}</p>
    <template v-else>
      <ResizeHandle
        class="grip"
        :label="`Tamaño ${of}`"
        :value="scale * 100"
        :min="70"
        :max="200"
        @start="before = scale"
        @drag="onDrag"
        @step="setScale(scale + $event * grow * 0.1)"
        @reset="setScale(1)"
      />
      <div class="board content">
      <ChordCard v-if="chord" :track="track" />
      <DrumPads v-if="drums" class="wide" :track="track" />
      <div v-else-if="props.board === 'both'" ref="row" class="wide pair">
        <NeckView :key="track.index" class="half" :track="track" :style="{ flexGrow: split }" />
        <ResizeHandle
          vertical
          label="Reparto entre el mástil y el teclado"
          :value="split * 100"
          :min="0"
          :max="100"
          @start="splitBefore = split"
          @drag="setSplit(splitBefore + $event / (width - DIVIDER))"
          @step="setSplit(split + $event * 0.05)"
          @reset="setSplit(DEFAULT_PREFERENCES.rowSplit)"
        />
        <KeyboardView class="half" :track="track" fit :style="{ flexGrow: 1 - split }" />
      </div>
      <div v-else class="wide">
        <NeckView v-if="props.board === 'neck'" :key="track.index" class="full" :track="track" />
        <KeyboardView v-else class="full" :track="track" />
      </div>
      </div>
      <p class="message cramped">No hay espacio para {{ drums ? 'la batería' : `el ${board.name}` }}: agranda la ventana.</p>
    </template>
  </section>
</template>

<style scoped>
.panel {
  display: flex;
  flex: 0 1 auto;
  flex-direction: column;
  gap: 0.5rem;
  min-height: 2.5rem;
  padding: 0 1rem 0 0.5rem;
  overflow: hidden;
  container-type: size;
}

.board {
  flex: 1 1 0;
  min-height: 0;
}

.content {
  display: flex;
  gap: 0.5rem;
}

/* En un teléfono el mástil no cabe: se desplaza él y el acorde queda quieto. */
.wide {
  flex: 1;
  min-width: 0;
  overflow: auto hidden;
}

.full {
  height: 100%;
}

.cramped {
  display: none;
}

/* Más chico que esto no se lee. */
@container (height < 6rem) {
  .neckScale .board,
  .neckScale .grip {
    display: none;
  }

  .neckScale .cramped {
    display: block;
  }
}

@container (height < 4.5rem) {
  .keyboardScale .board,
  .keyboardScale .grip {
    display: none;
  }

  .keyboardScale .cramped {
    display: block;
  }
}

/* El tirador queda del lado de la hoja. */
.top .grip {
  order: 1;
}

.grip {
  position: sticky;
  left: 0;
}

.pair {
  display: flex;
}

/* El ancho mínimo ya lo cuida el reparto. */
.pair .half {
  flex: 0 1 0;
  min-width: 0;
}

.message {
  padding: 0.5rem 0;
  color: var(--text-dim);
}
</style>
