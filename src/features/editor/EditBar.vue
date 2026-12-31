<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import { peakOf, toneName } from '../../domain/bend';
import { drumName } from '../../domain/drums';
import {
  beatsText,
  DURATION_NAMES,
  DURATIONS,
  describeWrongBar,
  VOICES,
} from '../../domain/editing';
import { EFFECTS, isBendShape } from '../../domain/effects';
import { spellingName } from '../../domain/staff';
import BarPanel from './BarPanel.vue';
import ChordPanel from './ChordPanel.vue';
import DiscardMenu from './DiscardMenu.vue';
import EffectsMenu from './EffectsMenu.vue';
import NoteIcon from './NoteIcon.vue';
import StaffTools from './StaffTools.vue';
import TextPanel from './TextPanel.vue';
import TransposePanel from './TransposePanel.vue';

const session = useSession();
const { store } = session;
const edit = computed(() => store.edit);
const stringed = computed(() => store.tracks[edit.value?.cursor.track ?? 0]?.kind === 'stringed');
/** Con la partitura a la vista. No depende del cursor: así la hoja no salta al pasar de una a otra. */
const staffTools = computed(() => store.sheetNotation !== 'tab' || !stringed.value);
/** El problema del compás donde se está; si no tiene, el primero que haya. */
const wrong = computed(() => {
  const all = store.wrongBars.filter(({ track }) => track === edit.value?.cursor.track);
  return all.find(({ bar }) => bar === edit.value?.cursor.bar) ?? all[0];
});
const place = computed(() => {
  const { bar, string } = edit.value?.cursor ?? { bar: 0, string: 1 };
  const step = edit.value?.step ?? 1;
  const where = `Compás ${bar + 1}, ${edit.value?.isGrace ? 'apoyatura del ' : ''}tiempo ${step}`;
  const { spelling, hasNote, reachable, drums, hit = null } = edit.value ?? {};
  if (drums) {
    if (hit === null) return where;
    return `${where}, ${drumName(hit).toLowerCase()}${hasNote ? '' : ' (Enter u otro clic lo escribe)'}`;
  }
  if (!spelling) return stringed.value ? `${where}, cuerda ${string}` : where;
  const name = `${where}, ${spellingName(spelling, store.latinNames)}`;
  if (hasNote) return name;
  return reachable
    ? `${name} (Enter u otro clic la escribe)`
    : `${name} (no se alcanza en este instrumento)`;
});
/** Lo que tiene la nota, sin abrir el panel. */
const effects = computed(() =>
  (edit.value?.effects ?? [])
    .map((id) => {
      const { name } = EFFECTS[id];
      return isBendShape(id) ? `${name} de ${toneName(peakOf(edit.value?.bend ?? []))}` : name;
    })
    .join(', '),
);
const draft = computed(() => {
  if (store.draft === 'failed') return 'No caben en el navegador: guarda el archivo';
  if (store.draft === 'pending') return 'Guardando cambios…';
  return store.edited ? 'Cambios guardados en este navegador' : '';
});
</script>

<template>
  <section class="edit" aria-label="Edición">
    <!-- El mouse no deja el foco en un botón: Enter sigue escribiendo la nota. -->
    <div class="tools" @mousedown.prevent>
      <div class="group" role="group" aria-label="Figura">
        <button
          v-for="duration in DURATIONS"
          :key="duration"
          type="button"
          class="tool"
          :disabled="!edit"
          :aria-pressed="edit?.value.duration === duration"
          :aria-label="DURATION_NAMES[duration]"
          :title="`${DURATION_NAMES[duration]} (− y + cambian la figura)`"
          @click="session.edit((e) => e.setValue({ duration }))"
        >
          <NoteIcon :duration="duration" />
        </button>
      </div>
      <div class="group" role="group" aria-label="Ritmo">
        <button type="button" class="tool" :disabled="!edit" :aria-pressed="Boolean(edit?.value.dots)" aria-label="Puntillo" title="Puntillo: dura la mitad más (.)" @click="session.edit((e) => e.toggleDot())">
          <svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="8" cy="18" rx="3.75" ry="2.75" transform="rotate(-20 8 18)" fill="currentColor" /><path d="M11.6 17V3" /><circle cx="17.5" cy="17.5" r="1.5" fill="currentColor" /></svg>
        </button>
        <button type="button" class="tool" :disabled="!edit" :aria-pressed="edit?.value.triplet" aria-label="Tresillo" title="Tresillo: tres en el tiempo de dos (/)" @click="session.edit((e) => e.toggleTriplet())">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11V6h5m8 0h5v5" /><path d="M10.5 3.5h3.25L11.75 6c3 0 2.75 3.75-1.25 2.75M5 20v-5m7 5v-5m7 5v-5" /></svg>
        </button>
        <button type="button" class="tool" :disabled="!edit" :aria-pressed="edit?.isRest" aria-label="Silencio" title="Silencio (R)" @click="session.edit((e) => e.rest())">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 3 5.5 6.5c-3.5 3-3 4 .5 7.5-5-1.5-6.5 1.5-3 4.5" /></svg>
        </button>
        <button type="button" class="tool" :disabled="!edit || edit.drums" :aria-pressed="edit?.isTied" aria-label="Ligar" title="Ligar con la nota anterior: sigue sonando (L)" @click="session.edit((e) => e.tie())">
          <svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="5" cy="13.5" rx="2.75" ry="2" transform="rotate(-20 5 13.5)" fill="currentColor" /><ellipse cx="17" cy="13.5" rx="2.75" ry="2" transform="rotate(-20 17 13.5)" fill="currentColor" /><path d="M7.6 12.5V3M19.6 12.5V3M5 18.5c3 3 9 3 12 0" /></svg>
        </button>
      </div>
      <EffectsMenu />
      <StaffTools v-if="staffTools" />
      <div class="group" role="group" aria-label="Tiempo">
        <button type="button" class="tool" :disabled="!edit" aria-label="Insertar tiempo" title="Insertar un tiempo antes (Insert)" @click="session.edit((e) => e.insertBeat())">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v16M20 4v16M12 8v8m-4-4h8" /></svg>
        </button>
        <button type="button" class="tool" :disabled="!edit" aria-label="Borrar tiempo" title="Borrar el tiempo completo (Ctrl + Supr)" @click="session.edit((e) => e.deleteBeat())">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4v16M20 4v16M8 12h8" /></svg>
        </button>
        <button type="button" class="tool" :disabled="!edit?.hasNote" aria-label="Borrar nota" title="Borrar la nota (Supr)" @click="session.edit((e) => e.deleteNote())">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5h13v14H8l-6-7zM11 9l6 6m0-6-6 6" /></svg>
        </button>
      </div>
      <BarPanel />
      <div class="group" role="group" aria-label="Compases">
        <button type="button" class="tool" :disabled="!edit" aria-label="Agregar compás al final" title="Agregar un compás al final (→ en el último también lo agrega)" @click="session.edit((e) => e.addBar())">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h10M2 12h10M2 18h10M12 6v12M18.5 8.5v7M15 12h7" /></svg>
        </button>
        <button type="button" class="tool" :disabled="!edit" aria-label="Insertar compás" title="Insertar un compás vacío antes de este (Ctrl + Insert)" @click="session.edit((e) => e.insertBar())">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6v12M22 6v12M2 6h4M2 12h4M2 18h4M18 6h4M18 12h4M18 18h4M12 8.5v7M8.5 12h7" /></svg>
        </button>
        <button type="button" class="tool" :disabled="!edit || (store.info?.barCount ?? 0) < 2" aria-label="Borrar compás" title="Borrar este compás en todas las pistas" @click="session.edit((e) => e.deleteBar())">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6v12M22 6v12M2 6h20M2 18h20M9 9l6 6m0-6-6 6" /></svg>
        </button>
      </div>
      <div class="group" role="group" aria-label="Historial">
        <button type="button" class="tool" :disabled="!edit?.undoLabel" aria-label="Deshacer" :title="edit?.undoLabel ? `Deshacer: ${edit.undoLabel} (Ctrl + Z)` : 'Nada que deshacer'" @click="session.edit((e) => e.undo())">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12H8" /></svg>
        </button>
        <button type="button" class="tool" :disabled="!edit?.redoLabel" aria-label="Rehacer" :title="edit?.redoLabel ? `Rehacer: ${edit.redoLabel} (Ctrl + Y)` : 'Nada que rehacer'" @click="session.edit((e) => e.redo())">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m16 4 5 5-5 5M21 9H10a6 6 0 0 0 0 12h6" /></svg>
        </button>
      </div>
      <div class="group end">
        <button type="button" title="Descarga la canción como archivo de Guitar Pro (Ctrl + S)" @click="session.saveGp()">Descargar .gp</button>
        <DiscardMenu v-if="store.edited || edit?.changed" />
        <button v-else type="button" title="Salir sin cambiar nada" @click="session.discardEdits()">Descartar y salir</button>
        <button type="button" class="done" title="Deja tus cambios en este navegador y vuelve a practicar (Esc)" @click="session.setEditing(false)">Guardar y salir</button>
      </div>
    </div>
    <p class="status">
      <span class="voices" role="group" aria-label="Voz" @mousedown.prevent>
        <span aria-hidden="true">Voz</span>
        <button
          v-for="n in VOICES"
          :key="n"
          type="button"
          class="voice"
          :class="{ used: edit?.voices.includes(n - 1) }"
          :aria-pressed="edit?.cursor.voice === n - 1"
          :aria-label="`Voz ${n}`"
          :title="`Voz ${n}${edit?.voices.includes(n - 1) ? ', con música en este compás' : ''}: una melodía aparte en el mismo pentagrama (Q)`"
          :disabled="!edit"
          @click="session.edit((e) => e.setVoice(n - 1))"
        >{{ n }}</button>
      </span>
      <span class="picking" @mousedown.prevent>
        <button type="button" class="pick" :disabled="!edit" :aria-pressed="Boolean(edit?.chosen || edit?.choosing)" :aria-label="beatsText(edit?.chosen ?? 0) || 'Elegir'" title="Elegir varios tiempos: muévete o toca hasta dónde (Mayús + flechas)" @click="session.edit((e) => e.toggleChoosing())">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V4h4m8 0h4v4m0 8v4h-4M8 20H4v-4M12 4h.01M12 20h.01M4 12h.01M20 12h.01M8.5 12h7" /></svg>
          <span class="full">{{ beatsText(edit?.chosen ?? 0) || 'Elegir' }}</span>
          <span v-if="edit?.chosen" class="short" aria-hidden="true">{{ edit.chosen }}</span>
        </button>
        <TransposePanel />
        <ChordPanel />
        <TextPanel />
      </span>
      <span class="place" :title="place">{{ place }}</span>
      <span v-if="effects" class="current">{{ effects }}</span>
      <button v-if="wrong" type="button" class="wrong" title="Ir a ese compás" @click="session.fixBar(wrong)">{{ describeWrongBar(wrong) }}</button>
      <span class="draft" role="status">{{ draft }}</span>
    </p>
  </section>
</template>

<style scoped>
.edit {
  display: grid;
  gap: 0.375rem;
  padding: 0.5rem 1rem;
  border-block: 1px solid var(--surface-hover);
  background: color-mix(in srgb, var(--well) 60%, var(--ground));
}

.tools {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1.25rem;
}

.tools :deep(.group) {
  display: flex;
  gap: 0.25rem;
}

.end {
  margin-inline-start: auto;
}

.tools :deep(.tool) {
  display: grid;
  place-items: center;
  width: var(--control);
  padding: 0;
}

.tools :deep(.tool svg) {
  width: 1.375rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.status {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.125rem 1.25rem;
  min-height: 1.5rem;
  color: var(--text-dim);
  font-size: var(--small);
}

.voices {
  display: flex;
  align-items: center;
  gap: 2px;
}

.voices > span {
  margin-inline-end: 0.25rem;
}

.voice {
  width: 1.625rem;
  height: 1.625rem;
  padding: 0;
  font-size: var(--small);
}

.voice:not(.used, [aria-pressed="true"]) {
  color: var(--text-dim);
}

@media (pointer: coarse), (max-width: 760px) {
  .voice {
    width: 2.25rem;
    height: 2.25rem;
  }
}

.picking {
  display: flex;
  gap: 0.25rem;
}

.pick,
.picking > :deep(.trigger) {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  width: auto;
  height: 1.625rem;
  padding: 0 0.5rem;
  font-size: var(--small);
}

.pick:not([aria-pressed="true"]),
.picking > :deep(.trigger:not(:disabled)) {
  color: var(--text);
}

.pick {
  /* «12 tiempos» no empuja lo que sigue. */
  min-width: 6.25rem;
}

.short {
  display: none;
}

@media (max-width: 760px) {
  .status {
    column-gap: 0.5rem;
  }

  .pick {
    min-width: 3rem;
  }

  .full {
    display: none;
  }

  .short {
    display: inline;
  }
}

/* Voces y botones en una fila también en los teléfonos angostos. */
@media (max-width: 380px) {
  .voices > span {
    display: none;
  }
}

.pick svg,
.picking > :deep(.trigger svg) {
  width: 1rem;
  height: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

@media (pointer: coarse), (max-width: 760px) {
  .pick,
  .picking > :deep(.trigger) {
    height: 2.25rem;
  }
}

.place {
  /* El resto de la línea no baila al mover el cursor. */
  min-width: 13rem;
  overflow: hidden;
  color: var(--text);
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wrong {
  height: auto;
  padding: 0;
  background: none;
  color: var(--danger);
  font-weight: 700;
  text-decoration: underline;
}

.draft {
  margin-inline-start: auto;
}

/* No caben todas en una fila: las de salir van junto al estado, y la hoja no pierde otra. */
@media (width > 760px) and (height > 430px) {
  .edit {
    position: relative;
  }

  .end {
    position: absolute;
    right: 1rem;
    bottom: 0.5rem;
  }

  .status {
    min-height: var(--control);
    padding-inline-end: 24rem;
  }
}

/* Con lugar, una línea: lo que se lee ahí cambia de largo y no debe mover la hoja. */
@media (width > 1200px) and (height > 430px) {
  .status {
    flex-wrap: nowrap;
  }

  .status > * {
    flex: none;
  }

  .status > .place {
    flex: 0 1 auto;
  }
}

/* En un portátil, las de la tablatura y las de la partitura entran justas en una fila. */
@media (760px < width <= 1500px) {
  .tools {
    column-gap: 0.5rem;
  }

  .tools :deep(.trigger.solid) {
    padding: 0 0.5rem;
  }

  .tools :deep(.group) {
    gap: 2px;
  }
}

/* Teléfono: una sola fila que se desliza, para no quitarle alto a la hoja. */
@media (max-width: 760px), (max-height: 430px) {
  .edit {
    padding: 0.375rem 0.75rem;
  }

  .tools {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .tools :deep(.group),
  .tools :deep(.group > button) {
    flex: none;
  }

  .draft {
    margin: 0;
  }
}
</style>
