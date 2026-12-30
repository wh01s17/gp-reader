<script setup lang="ts">
import SongList from '../library/SongList.vue';

defineProps<{ loading: boolean }>();
defineEmits<{ open: []; exercise: [] }>();

const keys = [
  ['Espacio', 'Reproducir o pausar'],
  ['←  →', 'Retroceder o avanzar: por nota en pausa, por compás sonando'],
  ['−  +', 'Más lento o más rápido, incluso mientras suena'],
  ['0', 'Velocidad original'],
  ['L', 'Repetir los compases elegidos'],
] as const;
</script>

<template>
  <section class="empty" aria-labelledby="empty-title">
    <h1 id="empty-title" class="title">Abre una tablatura</h1>
    <p class="hint">Suelta aquí un archivo .gp3, .gp4, .gp5, .gpx o .gp. No sale de tu equipo.</p>
    <div class="actions">
      <button type="button" class="main" :disabled="loading" @click="$emit('open')">Elegir archivo</button>
      <button type="button" :disabled="loading" @click="$emit('exercise')">Probar con un ejercicio</button>
    </div>
    <SongList class="recent" />
    <dl class="keys">
      <template v-for="[key, action] in keys" :key="key">
        <dt class="key">{{ key }}</dt>
        <dd>{{ action }}</dd>
      </template>
    </dl>
  </section>
</template>

<style scoped>
.empty {
  position: absolute;
  inset: 0;
  overflow: auto;
  padding: clamp(2rem, 14vh, 9rem) clamp(1rem, 10vw, 9rem) 2rem;
  background: var(--ground);
}

.title {
  font-size: 2.75rem;
  font-weight: 750;
  line-height: 1.05;
}

.hint {
  margin-top: 0.75rem;
  max-width: 44ch;
  color: var(--text-dim);
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1.5rem;
}

.main:not(:disabled) {
  background: var(--speed);
  color: var(--ink);
  font-weight: 700;
}

@media (hover: hover) {
  .main:hover:not(:disabled) {
    background: #ffb68a;
  }
}

.recent {
  max-width: 32rem;
  margin: 2rem 0 0 -0.75rem;
}

.keys {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.5rem 1.5rem;
  margin-top: 3rem;
  color: var(--text-dim);
}

.key {
  color: var(--text);
  font-weight: 700;
  white-space: pre;
}
</style>
