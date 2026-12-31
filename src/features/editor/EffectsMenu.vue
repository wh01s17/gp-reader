<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import { DYNAMICS, EFFECT_GROUPS, EFFECTS, type EffectId } from '../../domain/effects';
import PopMenu from '../../ui/PopMenu.vue';

/** Cómo se toca la nota del cursor. En un panel, con sus nombres: sueltos en la barra serían veinte iconos más. */
const session = useSession();
const { store } = session;
const edit = computed(() => store.edit);
const isOn = (id: EffectId) => Boolean(edit.value?.effects.includes(id));
const canUse = (id: EffectId) => Boolean(edit.value?.effectsHere.includes(id));
const keyOf = (id: EffectId) => ('key' in EFFECTS[id] ? EFFECTS[id].key : undefined);
</script>

<template>
  <PopMenu solid label="Efectos" title="Ligados, slides, vibrato, armónicos, acentos y dinámica" :disabled="!edit || edit.locked" :on="Boolean(edit?.effects.length)">
    <template #icon>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8c2-4 3-4 5 0s3 4 5 0 3-4 5 0 3 4 5 0M4 20l16-6" /></svg>
      Efectos
    </template>
    <template #default="{ open }">
      <div v-if="open" class="effects">
        <p v-if="!edit?.hasNotes" class="empty">Pon el cursor en una nota para elegir cómo suena.</p>
        <section v-for="group in EFFECT_GROUPS" :key="group.name" role="group" :aria-label="group.name">
          <h3 class="heading">{{ group.name }}</h3>
          <div class="grid">
            <button v-for="id in group.effects" :key="id" type="button" class="effect" :aria-pressed="isOn(id)" :disabled="!canUse(id)" :title="EFFECTS[id].hint" @click="session.edit((e) => e.toggleEffect(id))">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="EFFECTS[id].icon" /></svg>
              {{ EFFECTS[id].name }}
              <kbd v-if="keyOf(id)" aria-hidden="true">{{ keyOf(id) }}</kbd>
            </button>
          </div>
        </section>
        <section role="group" aria-label="Dinámica">
          <h3 class="heading">Dinámica, desde aquí hasta el próximo cambio</h3>
          <div class="dynamics">
            <button v-for="[value, name] in DYNAMICS" :key="value" type="button" class="dynamic" :aria-pressed="edit?.dynamic === value" :disabled="!edit?.hasNotes" @click="session.edit((e) => e.setDynamic(value))">{{ name }}</button>
          </div>
        </section>
      </div>
    </template>
  </PopMenu>
</template>

<style scoped>
.effects {
  display: grid;
  gap: 0.75rem;
  width: 40rem;
  max-width: 100%;
}

.empty {
  color: var(--text-dim);
}

.heading {
  margin: 0;
  padding: 0 0.5rem 0.125rem;
  color: var(--text-dim);
  font-size: var(--small);
  font-weight: 400;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(12.5rem, 1fr));
  gap: 2px;
}

.effect {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  height: 2.125rem;
  padding: 0 0.5rem;
  text-align: start;
}

.effect:not([aria-pressed="true"]) {
  background: none;
}

@media (hover: hover) {
  .effect:hover:not(:disabled, [aria-pressed="true"]) {
    background: var(--surface);
  }
}

.effect svg {
  flex: none;
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.effect kbd {
  margin-inline-start: auto;
  font: inherit;
  font-size: var(--small);
}

.effect:not(:disabled, [aria-pressed="true"]) kbd {
  color: var(--text-dim);
}

.dynamics {
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 2px;
  padding: 0 0.5rem;
}

.dynamic {
  height: 2.125rem;
  padding: 0;
  font-style: italic;
  font-weight: 700;
}

@media (pointer: coarse) {
  .effect,
  .dynamic {
    height: 2.5rem;
  }

  .effect kbd {
    display: none;
  }
}

@media (max-width: 480px) {
  .grid {
    grid-template-columns: 1fr 1fr;
  }

  .effect {
    gap: 0.375rem;
    padding: 0 0.25rem;
    font-size: var(--small);
    line-height: 1.1;
  }
}
</style>
