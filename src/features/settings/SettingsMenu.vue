<script setup lang="ts">
import { nextTick, shallowRef, useId, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';
import { KEYBOARD_STYLES, keyboardFinishOf } from '../../domain/keyboardFinish';
import { LAYOUT_IDS, layoutOf } from '../../domain/layout';
import { finishOf, NECK_STYLES } from '../../domain/neckFinish';
import { THEME_IDS, themeOf } from '../../domain/themes';
import { MAX_ZOOM, MIN_ZOOM, stepZoom } from '../../domain/view';
import type { NoteNames, NoteScope } from '../../storage/preferences';
import ChoiceGroup from '../../ui/ChoiceGroup.vue';
import PopMenu from '../../ui/PopMenu.vue';
import KeyboardSample from './KeyboardSample.vue';
import LayoutSample from './LayoutSample.vue';
import NeckSample from './NeckSample.vue';
import SwatchPicker from './SwatchPicker.vue';
import ThemeSample from './ThemeSample.vue';

const session = useSession();
const { store } = session;
const set = session.setPreferences;
const id = useId();

const TABS = [
  ['theme', 'Tema'],
  ['layout', 'Disposición'],
  ['sheet', 'Hoja'],
  ['neck', 'Mástil'],
  ['keyboard', 'Teclado'],
  ['notes', 'Notas'],
] as const;
type Tab = (typeof TABS)[number][0];
const tab = shallowRef<Tab>('theme');
const tabs = useTemplateRef<HTMLButtonElement[]>('tabs');

function onTabKey(event: KeyboardEvent) {
  const at = TABS.findIndex(([key]) => key === tab.value);
  const last = TABS.length - 1;
  const next = {
    ArrowRight: at === last ? 0 : at + 1,
    ArrowLeft: at === 0 ? last : at - 1,
    Home: 0,
    End: last,
  }[event.key];
  const target = next === undefined ? undefined : TABS[next];
  if (next === undefined || !target) return;
  // Si no, las flechas también moverían la canción.
  event.preventDefault();
  event.stopPropagation();
  tab.value = target[0];
  nextTick(() => tabs.value?.[next]?.focus());
}

const themes = THEME_IDS.map((key) => ({ id: key, name: themeOf(key).name }));
const necks = NECK_STYLES.map((key) => ({
  id: key,
  name: finishOf(key)?.name ?? (key === 'strings' ? 'De colores' : 'Del tema'),
}));
const keyboards = KEYBOARD_STYLES.map((key) => ({
  id: key,
  name: keyboardFinishOf(key)?.name ?? (key === 'colors' ? 'De colores' : 'Del tema'),
}));
const layouts = LAYOUT_IDS.map((key) => ({ id: key, name: layoutOf(key).name }));
const scopes: [NoteScope, string][] = [
  ['beat', 'Lo que suena'],
  ['next', 'Y la nota siguiente'],
  ['bar', 'Y el resto del compás'],
];
const names: [NoteNames, string][] = [
  ['none', 'Ninguno'],
  ['sounding', 'De las notas marcadas'],
  ['all', 'De todas'],
];
const spellings: [boolean, string][] = [
  [false, 'C D E'],
  [true, 'Do Re Mi'],
];
const checked = (event: Event) => (event.target as HTMLInputElement).checked;
</script>

<template>
  <PopMenu label="Ajustes">
    <template #icon>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M3 6h6M13 6h4M3 14h2M9 14h8" />
        <circle cx="11" cy="6" r="2" />
        <circle cx="7" cy="14" r="2" />
      </svg>
    </template>
    <template #default="{ open }">
      <div v-if="open" class="settings">
        <div class="tabs" role="tablist" aria-label="Ajustes" @keydown="onTabKey">
          <button
            v-for="[key, text] in TABS"
            :id="`${id}-${key}`"
            :key="key"
            ref="tabs"
            type="button"
            class="tab"
            role="tab"
            :aria-selected="tab === key"
            :aria-controls="`${id}-page`"
            :tabindex="tab === key ? 0 : -1"
            @click="tab = key"
          >
            {{ text }}
          </button>
        </div>
        <div :id="`${id}-page`" class="page" role="tabpanel" :aria-labelledby="`${id}-${tab}`">
          <SwatchPicker v-if="tab === 'theme'" v-slot="{ id: theme }" legend="Colores" :options="themes" :model-value="store.theme" @update:model-value="set({ theme: $event })">
            <ThemeSample :id="theme" />
          </SwatchPicker>

          <template v-else-if="tab === 'layout'">
            <!-- Cada muestra tiene los dos: elegir una con alguno oculto también lo abre. -->
            <SwatchPicker v-slot="{ id: layout }" legend="Mástil y teclado" :options="layouts" :model-value="store.layout" @update:model-value="set({ layout: $event, neck: true, keyboard: true })">
              <LayoutSample :id="layout" />
            </SwatchPicker>
            <p class="hint">En fila, el teclado muestra solo las octavas de la pista. Si no caben, se apilan.</p>
          </template>

          <template v-else-if="tab === 'sheet'">
            <div class="line">
              <span>Tamaño</span>
              <div class="zoom" role="group" aria-label="Tamaño de la hoja">
                <button type="button" class="step" aria-label="Achicar la hoja" :disabled="store.zoom <= MIN_ZOOM" @click="set({ zoom: stepZoom(store.zoom, -1) })">
                  <svg class="sign" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12" /></svg>
                </button>
                <button type="button" class="percent" :aria-label="`Tamaño ${Math.round(store.zoom * 100)} %, volver a 100 %`" title="Volver a 100 %" @click="set({ zoom: 1 })">
                  {{ Math.round(store.zoom * 100) }} %
                </button>
                <button type="button" class="step" aria-label="Agrandar la hoja" :disabled="store.zoom >= MAX_ZOOM" @click="set({ zoom: stepZoom(store.zoom, 1) })">
                  <svg class="sign" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12M10 4v12" /></svg>
                </button>
              </div>
            </div>
            <label class="check">
              <input type="checkbox" :checked="store.singleLine" @change="set({ singleLine: checked($event) })" />
              Todo en una línea
            </label>
          </template>

          <template v-else-if="tab === 'neck'">
            <SwatchPicker v-slot="{ id: style }" legend="Tipo" :options="necks" :model-value="store.neckStyle" @update:model-value="set({ neckStyle: $event })">
              <NeckSample :id="style" />
            </SwatchPicker>
            <label class="check">
              <input type="checkbox" :checked="store.neckMotion" @change="set({ neckMotion: checked($event) })" />
              Cuerdas que vibran
            </label>
            <label class="check">
              <input type="checkbox" :checked="store.leftHanded" @change="set({ leftHanded: checked($event) })" />
              Mástil para zurdos
            </label>
          </template>

          <template v-else-if="tab === 'keyboard'">
            <SwatchPicker v-slot="{ id: style }" legend="Tipo" :options="keyboards" :model-value="store.keyboardStyle" @update:model-value="set({ keyboardStyle: $event })">
              <KeyboardSample :id="style" />
            </SwatchPicker>
            <label class="check">
              <input type="checkbox" :checked="store.keyboardMotion" @change="set({ keyboardMotion: checked($event) })" />
              Teclas que se hunden
            </label>
            <label class="check">
              <input type="checkbox" :checked="store.fitKeyboard" @change="set({ fitKeyboard: checked($event) })" />
              Solo las octavas de la pista
            </label>
          </template>

          <template v-else>
            <ChoiceGroup legend="Qué se marca en el mástil y el teclado" :options="scopes" :model-value="store.noteScope" @update:model-value="set({ noteScope: $event })" />
            <ChoiceGroup legend="Nombres" :options="names" :model-value="store.noteNames" @update:model-value="set({ noteNames: $event })" />
            <ChoiceGroup row legend="Escritura" :options="spellings" :model-value="store.latinNames" @update:model-value="set({ latinNames: $event })" />
          </template>
        </div>
      </div>
    </template>
  </PopMenu>
</template>

<style scoped>
.settings {
  width: 26rem;
  max-width: 100%;
}

.tabs {
  display: flex;
  overflow: auto hidden;
  margin: -0.25rem 0 1rem;
  border-bottom: 1px solid var(--surface-hover);
}

.tab {
  flex: 1 1 auto;
  padding: 0 0.25rem;
  border-radius: 0;
  background: none;
  color: var(--text-dim);
}

.tab[aria-selected="true"] {
  box-shadow: inset 0 -3px var(--text);
  color: var(--text);
  font-weight: 700;
}

.tab:focus-visible {
  outline-offset: -2px;
}

.hint {
  color: var(--text-dim);
  font-size: var(--small);
}

.page {
  display: grid;
  gap: 1rem;
}

.line {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.zoom {
  display: flex;
  gap: 0.25rem;
}

.step {
  display: grid;
  place-items: center;
  width: var(--control);
  padding: 0;
}

.sign {
  width: 1rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.25;
  stroke-linecap: round;
}

.percent {
  width: 4rem;
  padding: 0;
  background: none;
  font-variant-numeric: tabular-nums;
}

.check {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-height: 2rem;
  cursor: pointer;
}

.check input {
  width: 1rem;
  height: 1rem;
  margin: 0;
  accent-color: var(--text);
}

/* Que quepan las seis en un teléfono. */
@media (max-width: 480px) {
  .tab {
    font-size: var(--small);
  }
}

@media (forced-colors: active) {
  .tab[aria-selected="true"] {
    border-bottom: 3px solid Highlight;
  }
}
</style>
