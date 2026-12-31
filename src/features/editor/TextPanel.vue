<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import { useSession } from '../../app/session';
import { SECTION_NAMES } from '../../domain/barMarks';
import { VERSES } from '../../domain/editing';
import NumberField from '../../ui/NumberField.vue';
import PopMenu from '../../ui/PopMenu.vue';
import TextField from '../../ui/TextField.vue';

/** Lo que se lee en la hoja: el nombre de la sección, un texto sobre la nota y la letra. */
const session = useSession();
const { store } = session;
const bar = computed(() => store.edit?.cursor.bar ?? 0);
const section = computed(() => store.edit?.marks.section ?? '');
const setSection = (name: string) => session.edit((editor) => editor.bars.setSection(name));

const index = shallowRef(0);
/** Un archivo puede traer más de las que se ofrecen. */
const count = computed(() => Math.max(VERSES, store.edit?.verses.length ?? 0));
const verse = computed(() => store.edit?.verses[index.value] ?? { text: '', startBar: bar.value });
const setVerse = (change: Partial<typeof verse.value>) => {
  const [at, wanted] = [index.value, { ...verse.value, ...change }];
  session.edit((editor) => editor.words.setVerse(at, wanted));
};
</script>

<template>
  <PopMenu solid label="Texto" title="Secciones, texto sobre la nota y letra" :disabled="!store.edit">
    <template #icon>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8V4h14v4M12 4v16M9 20h6" /></svg>
      <span class="name">Texto</span>
    </template>
    <template #default="{ open }">
      <div v-if="open && store.edit" class="texts">
        <section>
          <TextField :caption="`Sección que empieza en el compás ${bar + 1}`" :value="section" @commit="setSection" />
          <div class="names" role="group" aria-label="Nombres comunes">
            <button v-for="name in SECTION_NAMES" :key="name" type="button" class="small" :aria-pressed="section === name" @click="setSection(section === name ? '' : name)">{{ name }}</button>
          </div>
        </section>
        <TextField caption="Texto sobre la nota" :value="store.edit.text ?? ''" :disabled="store.edit.text === null" :placeholder="store.edit.text === null ? 'Aquí todavía no hay nada escrito' : ''" @commit="(text) => session.edit((e) => e.words.setText(text))" />
        <section role="group" aria-label="Letra">
          <div class="verses">
            <span class="caption">Letra, estrofa</span>
            <button v-for="n in count" :key="n" type="button" class="small" :aria-label="`Estrofa ${n}`" :aria-pressed="index === n - 1" @click="index = n - 1">{{ n }}</button>
            <div class="start">
              <NumberField label="Compás donde empieza la letra" caption="Desde el compás" :value="verse.startBar + 1" :min="1" :max="store.info?.barCount ?? 1" @commit="setVerse({ startBar: $event - 1 })" />
            </div>
          </div>
          <TextField :key="index" :label="`Letra de la estrofa ${index + 1}`" :rows="5" :value="verse.text" @commit="(text) => setVerse({ text })" />
          <p class="hint">Va una sílaba por nota. Separa las palabras con espacios y las sílabas con guiones: can-ción. Un _ la alarga sobre la nota siguiente.</p>
        </section>
      </div>
    </template>
  </PopMenu>
</template>

<style scoped>
/* En el teléfono, el icono basta: voces y botones van en una fila. */
@media (max-width: 760px) {
  .name {
    display: none;
  }
}

.texts {
  display: grid;
  gap: 1.25rem;
  width: 26rem;
  max-width: 100%;
}

.texts section {
  display: grid;
  gap: 0.5rem;
}

.caption,
.hint {
  margin: 0;
  color: var(--text-dim);
  font-size: var(--small);
}

.names {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(4.75rem, 1fr));
  gap: 2px;
}

.verses {
  display: flex;
  align-items: end;
  gap: 2px;
}

.verses .caption {
  align-self: center;
  margin-inline-end: 0.5rem;
}

.small {
  height: 2.125rem;
  padding: 0 0.5rem;
  font-size: var(--small);
}

.verses .small {
  width: 2.125rem;
  padding: 0;
}

.start {
  margin-inline-start: auto;
}
</style>
