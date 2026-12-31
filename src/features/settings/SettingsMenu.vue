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
import {
  DEFAULT_PREFERENCES,
  type MenuBarStyle,
  type NoteNames,
  type NoteScope,
} from '../../storage/preferences';
import ChoiceGroup from '../../ui/ChoiceGroup.vue';
import PopMenu from '../../ui/PopMenu.vue';
import { onPhone } from '../../ui/phone';
import SizeStepper from '../../ui/SizeStepper.vue';
import ClickOptions from '../mixer/ClickOptions.vue';
import KeyboardSample from './KeyboardSample.vue';
import LayoutSample from './LayoutSample.vue';
import MidiKeyboard from './MidiKeyboard.vue';
import NeckSample from './NeckSample.vue';
import SheetSample from './SheetSample.vue';
import SoundBankPage from './SoundBankPage.vue';
import SwatchPicker from './SwatchPicker.vue';
import ThemeSample from './ThemeSample.vue';

/** Todos los ajustes en un lugar. `foot`: también el afinador, los atajos y la versión. */
defineProps<{ foot?: boolean }>();
defineEmits<{ help: []; about: [] }>();
const session = useSession();
const { store } = session;
const set = session.setPreferences;
const id = useId();

const TABS = [
  [
    'theme',
    'Tema',
    'M12 3a9 9 0 1 0 0 18c2 0 2-1.5 1.25-2.5-.9-1.3 0-2.5 1.5-2.5H18a3 3 0 0 0 3-3c0-5.5-4-10-9-10zM7.5 12h.01M9.5 7.5h.01M14.5 7.5h.01',
  ],
  ['layout', 'Disposición', 'M3 4h18v16H3zM3 9h18M9 9v11'],
  ['sheet', 'Hoja', 'M6 3h12v18H6zM9 8h6M9 12h6M9 16h6'],
  ['neck', 'Mástil', 'M2 5h20v14H2zM8 5v14M16 5v14M2 9.5h20M2 14.5h20'],
  ['keyboard', 'Teclado', 'M3 5h18v14H3zM9 5v14M15 5v14M7.5 5v7h3V5M13.5 5v7h3V5'],
  ['notes', 'Notas', 'M10 17V4l8 2.5V10M10 17a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0z'],
  ['click', 'Metrónomo', 'M8.5 3h7L19 21H5zM6 16h12M12 16l5-10'],
  ['sounds', 'Sonidos', 'M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12'],
] as const;
type Tab = (typeof TABS)[number][0];
const tab = shallowRef<Tab>('theme');
const tabs = useTemplateRef<HTMLButtonElement[]>('tabs');

function onTabKey(event: KeyboardEvent) {
  const at = TABS.findIndex(([key]) => key === tab.value);
  const last = TABS.length - 1;
  const next = {
    ArrowRight: at === last ? 0 : at + 1,
    ArrowDown: at === last ? 0 : at + 1,
    ArrowLeft: at === 0 ? last : at - 1,
    ArrowUp: at === 0 ? last : at - 1,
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
const bars: [MenuBarStyle, string][] = [
  ['simple', 'Simple'],
  ['classic', 'Clásica'],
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
  <PopMenu solid flat label="Ajustes">
    <template #icon>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M3 6h6M13 6h4M3 14h2M9 14h8" />
        <circle cx="11" cy="6" r="2" />
        <circle cx="7" cy="14" r="2" />
      </svg>
      <span class="word">Ajustes</span>
    </template>
    <template #default="{ open, close }">
      <div class="settings">
        <div class="tabs" role="tablist" aria-label="Ajustes" @keydown="onTabKey">
          <button
            v-for="[key, text, icon] in TABS"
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
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="icon" /></svg>
            {{ text }}
          </button>
        </div>
        <!-- Siempre en la página: `?` pulsa el suyo aunque el panel esté cerrado. -->
        <div v-if="foot" class="foot">
          <button type="button" class="tab" @click="close(), session.openTuner()">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3v7a4 4 0 0 0 8 0V3M12 14v7" /></svg>
            Afinador
          </button>
          <button type="button" class="tab" data-shortcut="help" @click="close(), $emit('help')">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 6h20v12H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10" /></svg>
            Atajos de teclado
          </button>
          <button type="button" class="tab" @click="close(), $emit('about')">
            <svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01" /></svg>
            Acerca de GP Reader
          </button>
        </div>
        <div v-if="open" :id="`${id}-page`" class="page" role="tabpanel" :aria-labelledby="`${id}-${tab}`">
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
              <ChoiceGroup row legend="Barra de arriba" :options="bars" :model-value="store.menuBar" @update:model-value="set({ menuBar: $event })" />
              <p class="hint">La clásica suma los menús Edición, Ver, Reproducción, Herramientas y Ayuda.</p>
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
            <label class="check">
              <input type="checkbox" :checked="store.repeatSigns" @change="set({ repeatSigns: checked($event) })" />
              Signos de repetir compases
            </label>
            <p class="hint">Sin ellos, cada compás muestra las notas que repite.{{ store.edited ? ' Como esta canción tiene cambios, puede que lo veas recién al volver a abrirla.' : '' }}</p>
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

          <ClickOptions v-else-if="tab === 'click'" />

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
            <MidiKeyboard />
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
/* Alto fijo: al pasar de una sección a otra nada se mueve. */
.settings {
  display: grid;
  grid-template: minmax(0, 1fr) auto / 11.5rem minmax(0, 1fr);
  gap: 0 1.25rem;
  width: 42rem;
  max-width: 100%;
  height: min(36rem, 100dvh - 7rem);
}

.tabs {
  display: grid;
  align-content: start;
  overflow: auto;
}

.foot {
  display: grid;
  grid-column: 1;
  padding-top: 0.5rem;
  border-top: 1px solid var(--surface-hover);
}

.tab {
  display: flex;
  flex: none;
  align-items: center;
  gap: 0.75rem;
  height: 2.25rem;
  padding: 0 0.5rem;
  background: none;
  text-align: start;
  white-space: nowrap;
}

.tab[aria-selected="true"] {
  background: var(--surface-hover);
  font-weight: 700;
}

.tab:focus-visible {
  outline-offset: -2px;
}

.icon {
  flex: none;
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.hint {
  color: var(--text-dim);
  font-size: var(--small);
}

.page {
  display: grid;
  grid-row: 1 / -1;
  grid-column: 2;
  align-content: start;
  gap: 1rem;
  padding: 0.25rem 0.5rem 0.25rem 0.25rem;
  overflow: auto;
  scrollbar-gutter: stable;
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

/* En un teléfono las secciones van arriba, y lo demás al final. */
@media (max-width: 760px), (max-height: 430px) {
  .settings {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    width: 26rem;
    height: auto;
  }

  .tabs {
    grid-template-columns: 1fr 1fr;
    overflow: visible;
  }

  .page {
    padding: 0;
    overflow: visible;
  }

  .foot {
    order: 1;
  }
}

@media (forced-colors: active) {
  .tab[aria-selected="true"] {
    border: 3px solid Highlight;
  }
}
</style>
