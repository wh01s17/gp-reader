<script setup lang="ts">
import { nextTick, shallowRef, useId, useTemplateRef } from 'vue';
import { useSession } from '../../app/session';
import { KEYBOARD_STYLES, keyboardFinishOf } from '../../domain/keyboardFinish';
import { LAYOUT_IDS, layoutOf } from '../../domain/layout';
import { finishOf, NECK_STYLES } from '../../domain/neckFinish';
import {
  MUSIC_FONT_INFO,
  MUSIC_FONTS,
  type NoteSpacing,
  TAB_DIGIT_INFO,
  TAB_DIGITS,
  type TabRhythm,
} from '../../domain/sheetStyle';
import { THEME_IDS, themeOf } from '../../domain/themes';
import {
  MAX_UI_SIZE,
  MAX_ZOOM,
  MIN_UI_SIZE,
  MIN_ZOOM,
  stepUiSize,
  stepZoom,
} from '../../domain/view';
import { DEFAULT_PREFERENCES, type NoteNames, type NoteScope } from '../../storage/preferences';
import ChoiceGroup from '../../ui/ChoiceGroup.vue';
import PopMenu from '../../ui/PopMenu.vue';
import { onPhone } from '../../ui/phone';
import SizeStepper from '../../ui/SizeStepper.vue';
import KeyboardSample from './KeyboardSample.vue';
import LayoutSample from './LayoutSample.vue';
import NeckSample from './NeckSample.vue';
import SheetSample from './SheetSample.vue';
import SoundBankPage from './SoundBankPage.vue';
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
  ['sounds', 'Sonidos'],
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
const musicFonts = MUSIC_FONTS.map((key) => ({ id: key, name: MUSIC_FONT_INFO[key].name }));
const digits = TAB_DIGITS.map((key) => ({ id: key, name: TAB_DIGIT_INFO[key].name }));
const rhythms: [TabRhythm, string][] = [
  ['auto', 'Automático'],
  ['none', 'Oculto'],
  ['beams', 'Notas unidas'],
  ['flags', 'Notas sueltas'],
];
const spacings: [NoteSpacing, string][] = [
  ['tight', 'Juntas'],
  ['normal', 'Normal'],
  ['wide', 'Separadas'],
];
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
            <!-- En un teléfono la barra ocupa justo el ancho: no hay cómo agrandarla. -->
            <template v-if="!onPhone()">
              <div class="line">
                <span>Tamaño de la interfaz</span>
                <SizeStepper of="la interfaz" :value="store.uiSize" :min="MIN_UI_SIZE" :max="MAX_UI_SIZE" @step="set({ uiSize: stepUiSize(store.uiSize, $event) })" @reset="set({ uiSize: 1 })" />
              </div>
              <p class="hint">También cambia la hoja. En una ventana chica crece solo hasta donde quepa.</p>
            </template>
          </template>

          <template v-else-if="tab === 'sheet'">
            <div class="line">
              <span>Tamaño</span>
              <SizeStepper of="la hoja" :value="store.sheetZoom" :min="MIN_ZOOM" :max="MAX_ZOOM" @step="session.setZoom(stepZoom(store.sheetZoom, $event))" @reset="session.setZoom(store.orchestra ? DEFAULT_PREFERENCES.orchestraZoom : 1)" />
            </div>
            <label class="check">
              <input type="checkbox" :checked="store.singleLine" @change="set({ singleLine: checked($event) })" />
              Todo en una línea
            </label>
            <SwatchPicker v-slot="{ id: font }" four legend="Símbolos" :options="musicFonts" :model-value="store.musicFont" @update:model-value="set({ musicFont: $event })">
              <SheetSample :font="font" />
            </SwatchPicker>
            <SwatchPicker v-slot="{ id: digit }" four legend="Números de la tablatura" :options="digits" :model-value="store.tabDigits" @update:model-value="set({ tabDigits: $event })">
              <SheetSample :digits="digit" />
            </SwatchPicker>
            <ChoiceGroup columns legend="Ritmo bajo la tablatura" :options="rhythms" :model-value="store.tabRhythm" @update:model-value="set({ tabRhythm: $event })" />
            <ChoiceGroup row legend="Distancia entre notas" :options="spacings" :model-value="store.noteSpacing" @update:model-value="set({ noteSpacing: $event })" />
          </template>

          <SoundBankPage v-else-if="tab === 'sounds'" />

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
