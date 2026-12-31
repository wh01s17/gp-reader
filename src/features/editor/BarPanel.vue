<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import {
  ALL_FIFTHS,
  accidentalsText,
  DENOMINATORS,
  FEELS,
  type Feel,
  keyLabel,
  MAX_ENDINGS,
  MAX_NUMERATOR,
  MAX_REPEATS,
} from '../../domain/barMarks';
import { beatsText, DURATION_NAMES } from '../../domain/editing';
import { type Meter, meterName } from '../../domain/metronome';
import { MAX_TEMPO, METERS, MIN_TEMPO } from '../../domain/newSong';
import { rangeName } from '../../domain/tabs';
import NumberField from '../../ui/NumberField.vue';
import PopMenu from '../../ui/PopMenu.vue';
import { useChosenBars } from './chosenBars';

/** Lo que vale para todos los instrumentos: compás, tonalidad, tempo, swing y repeticiones. */
const session = useSession();
const { store } = session;
const marks = computed(() => store.edit?.marks);
const meter = computed(() => marks.value?.meter ?? { numerator: 4, denominator: 4 });
const bar = computed(() => store.edit?.cursor.bar ?? 0);

/** Lo que se copiaría: lo elegido o el compás del cursor. */
const bars = useChosenBars();
const chosen = computed(() => {
  const beats = store.edit?.chosen;
  return beats
    ? `${beatsText(beats)} de la voz ${(store.edit?.cursor.voice ?? 0) + 1}`
    : rangeName(bars.value);
});

const setMeter = (change: Partial<Meter>) =>
  session.edit((editor) => editor.bars.setMeter({ ...meter.value, ...change }));

const KEYS = [false, true].map((minor) => ({
  name: minor ? 'Menor' : 'Mayor',
  keys: ALL_FIFTHS.map((fifths) => ({ fifths, minor, id: `${fifths},${minor}` })),
}));
const FIGURES = DURATION_NAMES;
const keyId = computed(() => `${marks.value?.key.fifths},${marks.value?.key.minor}`);
function setKey(event: Event) {
  const [fifths, minor] = (event.target as HTMLSelectElement).value.split(',');
  session.edit((editor) => editor.bars.setKey({ fifths: Number(fifths), minor: minor === 'true' }));
}
function setFeel(event: Event) {
  const feel = Number((event.target as HTMLSelectElement).value) as Feel;
  session.edit((editor) => editor.bars.setFeel(feel));
}
function setDenominator(event: Event) {
  setMeter({ denominator: Number((event.target as HTMLSelectElement).value) });
}

const repeatText = computed(() => {
  const { repeats, repeatFrom, unclosed, endings } = marks.value ?? {};
  if (unclosed) return 'Falta marcar en qué compás termina la repetición.';
  if (repeats && repeatFrom === bar.value) return 'Se repite solo este compás.';
  if (repeats) return `Desde aquí vuelve al compás ${(repeatFrom ?? 0) + 1}.`;
  if (endings?.length) return `Se toca solo en la vuelta ${endings.join(', ')}.`;
  return 'Marca dónde empieza y dónde termina lo que se repite.';
});
</script>

<template>
  <PopMenu solid label="Compás" title="Copiar y pegar, compás, tonalidad, tempo, swing y repeticiones" :disabled="!marks">
    <template #icon>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5v14M21 5v14M12.5 4.5 9 9h5m-1.5-4.5v7M12.5 13 9 17.5h5M12.5 13v7" /></svg>
      Compás
    </template>
    <template #default="{ open }">
      <div v-if="open && marks" class="bar">
        <section role="group" aria-label="Copiar y pegar">
          <h3 class="heading">{{ chosen }}</h3>
          <div class="copy">
            <button type="button" title="Con sus notas, silencios, efectos y dinámica (Ctrl + C)" @click="session.copyBars()">Copiar</button>
            <button v-if="store.tracks.length > 1" type="button" title="Copiar en todos los instrumentos" @click="session.copyBars({ all: true })">Copiar todos</button>
            <button type="button" title="Copiar y dejar vacío (Ctrl + X)" @click="session.copyBars({ cut: true })">Cortar</button>
            <button type="button" :disabled="!store.edit?.clip?.fits" title="Reemplaza lo que haya desde este compás (Ctrl + V)" @click="session.pasteBars(false)">Pegar encima</button>
            <button type="button" :disabled="!store.edit?.clip?.fits" title="Agrega compases antes de este y corre los demás" @click="session.pasteBars(true)">Pegar en nuevos</button>
          </div>
          <p class="hint" role="status">{{ store.clip ? `Copiado: ${store.clip}.` : 'Arrastra sobre la hoja para elegir varios compases, o dentro de uno para elegir tiempos. El clic derecho también abre estas opciones.' }}</p>
        </section>
        <section role="group" aria-label="Desde este compás">
          <h3 class="heading">Desde el compás {{ bar + 1 }} hasta el próximo cambio</h3>
          <div class="meters" role="group" aria-label="Compases comunes">
            <button v-for="option in METERS" :key="meterName(option)" type="button" class="small" :aria-pressed="meterName(option) === meterName(meter)" @click="setMeter(option)">{{ meterName(option) }}</button>
          </div>
          <div class="fields">
            <NumberField label="Tiempos por compás" caption="Tiempos" :value="meter.numerator" :min="1" :max="MAX_NUMERATOR" @commit="setMeter({ numerator: $event })" />
            <label class="field">
              <span class="caption">Figura de cada tiempo</span>
              <select :value="meter.denominator" @change="setDenominator">
                <option v-for="value in DENOMINATORS" :key="value" :value="value">{{ value }}, {{ FIGURES[value].toLowerCase() }}</option>
              </select>
            </label>
            <NumberField label="Tempo en negras por minuto" caption="Tempo (BPM)" :value="marks.tempo" :min="MIN_TEMPO" :max="MAX_TEMPO" @commit="(tempo) => session.edit((e) => e.bars.setTempo(tempo))" />
            <button v-if="marks.tempoHere && bar" type="button" class="drop" title="Seguir con el tempo que venía" @click="session.edit((e) => e.bars.dropTempo())">Quitar tempo</button>
          </div>
          <div class="pair">
            <label class="field">
              <span class="caption">Tonalidad</span>
              <select :value="keyId" @change="setKey">
                <optgroup v-for="mode in KEYS" :key="mode.name" :label="mode.name">
                  <option v-for="key in mode.keys" :key="key.id" :value="key.id">{{ keyLabel(key, store.latinNames) }}, {{ accidentalsText(key.fifths) }}</option>
                </optgroup>
              </select>
            </label>
            <label class="field">
              <span class="caption">Swing</span>
              <select :value="marks.feel" @change="setFeel">
                <option v-for="[value, name] in FEELS" :key="value" :value="value">{{ name }}</option>
              </select>
            </label>
          </div>
        </section>
        <section role="group" aria-label="Repetición">
          <h3 class="heading">Repetición</h3>
          <div class="repeat">
            <button type="button" class="mark" :aria-pressed="marks.repeatStart" title="Empieza a repetirse en este compás ([)" @click="session.edit((e) => e.bars.toggleRepeatStart())">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4v16" stroke-width="4" /><path d="M10.5 4v16" /><circle cx="16" cy="9" r="1.75" fill="currentColor" stroke="none" /><circle cx="16" cy="15" r="1.75" fill="currentColor" stroke="none" /></svg>
              Empieza aquí
            </button>
            <button type="button" class="mark" :aria-pressed="marks.repeats > 0" title="Se repite hasta el final de este compás (])" @click="session.edit((e) => e.bars.toggleRepeatEnd())">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 4v16" stroke-width="4" /><path d="M13.5 4v16" /><circle cx="8" cy="9" r="1.75" fill="currentColor" stroke="none" /><circle cx="8" cy="15" r="1.75" fill="currentColor" stroke="none" /></svg>
              Termina aquí
            </button>
            <div class="times" :inert="!marks.repeats" :class="{ off: !marks.repeats }">
              <NumberField label="Veces que suena en total" caption="Veces" :value="marks.repeats || 2" :min="2" :max="MAX_REPEATS" @commit="(times) => session.edit((e) => e.bars.setRepeats(times))" />
            </div>
          </div>
          <p class="hint" :class="{ missing: marks.unclosed }" role="status">{{ repeatText }}</p>
          <h3 class="heading">Final distinto: tocar este compás solo en la vuelta</h3>
          <div class="endings">
            <button v-for="pass in MAX_ENDINGS" :key="pass" type="button" class="small" :aria-label="`Vuelta ${pass}`" :aria-pressed="marks.endings.includes(pass)" @click="session.edit((e) => e.bars.toggleEnding(pass))">{{ pass }}</button>
          </div>
        </section>
      </div>
    </template>
  </PopMenu>
</template>

<style scoped>
.bar {
  display: grid;
  gap: 1.25rem;
  width: 30rem;
  max-width: 100%;
}

.bar section {
  display: grid;
  gap: 0.75rem;
}

.heading {
  margin: 0;
  color: var(--text-dim);
  font-size: var(--small);
  font-weight: 400;
}

.copy {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.copy button {
  flex: 1;
  height: 2.125rem;
  padding: 0 0.5rem;
  white-space: nowrap;
}

.meters,
.endings {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 2px;
}

.small {
  height: 2.125rem;
  padding: 0;
}

.fields,
.repeat {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  gap: 0.75rem;
}

.pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
}

.field {
  display: grid;
  gap: 0.25rem;
  min-width: 0;
}

.field select {
  width: 100%;
  min-width: 4rem;
}

.caption {
  color: var(--text-dim);
  font-size: var(--small);
  line-height: 1;
}

.drop {
  margin-inline-start: auto;
}

.mark {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.mark svg {
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
}

.times {
  margin-inline-start: auto;
}

.times.off {
  opacity: 0.4;
}

.hint {
  margin: 0;
  color: var(--text-dim);
  font-size: var(--small);
}

.missing {
  color: var(--text);
}

@media (max-width: 480px) {
  .meters {
    grid-template-columns: repeat(4, 1fr);
  }

  .pair {
    grid-template-columns: 1fr;
  }
}

@media (pointer: coarse) {
  .small {
    height: 2.5rem;
  }
}
</style>
