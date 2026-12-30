<script setup lang="ts">
import { useTemplateRef } from 'vue';

const groups = [
  {
    title: 'Reproducir',
    keys: [
      ['Espacio', 'Reproducir o pausar'],
      ['Mayús + Espacio', 'Desde el inicio'],
      ['←  →', 'Una nota en pausa, un compás sonando'],
      ['Ctrl + ←  →', 'Compás anterior o siguiente'],
      ['Alt + Mayús + ←  →', 'Sección anterior o siguiente'],
      ['Inicio  Fin', 'Primer o último compás'],
    ],
  },
  {
    title: 'Practicar',
    keys: [
      ['−  +', 'Más lento o más rápido'],
      ['0', 'Velocidad original'],
      ['L', 'Bucle'],
      ['Mayús + L', 'Entrenador'],
      ['N', 'Metrónomo'],
      ['C', 'Cuenta previa'],
    ],
  },
  {
    title: 'Pistas',
    keys: [
      ['Ctrl + ↑  ↓', 'Pista anterior o siguiente'],
      ['S', 'Solo'],
      ['M', 'Silenciar'],
    ],
  },
  {
    title: 'Ver y abrir',
    keys: [
      ['F', 'Mástil'],
      ['K', 'Teclado'],
      ['P', 'Partitura'],
      ['G', 'Mapa de la canción'],
      ['O', 'Abrir'],
      ['Ctrl + P', 'Imprimir'],
      ['?', 'Esta ayuda'],
    ],
  },
] as const;

const dialog = useTemplateRef<HTMLDialogElement>('dialog');
defineExpose({ show: () => dialog.value?.showModal() });
</script>

<template>
  <dialog ref="dialog" class="dialog" aria-labelledby="shortcuts-title" closedby="any">
    <header class="head">
      <h2 id="shortcuts-title" class="heading">Atajos de teclado</h2>
      <button type="button" autofocus @click="dialog?.close()">Cerrar</button>
    </header>
    <div class="groups">
      <section v-for="group in groups" :key="group.title">
        <h3 class="title">{{ group.title }}</h3>
        <dl class="keys">
          <template v-for="[key, action] in group.keys" :key="key">
            <dt class="key">{{ key }}</dt>
            <dd>{{ action }}</dd>
          </template>
        </dl>
      </section>
    </div>
  </dialog>
</template>

<style scoped>
.dialog {
  width: min(56rem, calc(100vw - 2rem));
  max-height: calc(100dvh - 2rem);
  padding: 1.25rem 1.5rem 1.5rem;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--ground);
  color: var(--text);
}

.dialog::backdrop {
  background: rgb(0 0 0 / 50%);
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.heading {
  font-size: var(--large);
}

.groups {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: 1.5rem 2.5rem;
  margin-top: 1rem;
}

.title {
  margin: 0 0 0.5rem;
  color: var(--text-dim);
  font-size: var(--small);
  font-weight: 400;
}

.keys {
  display: grid;
  grid-template-columns: 9.5rem 1fr;
  gap: 0.4rem 1rem;
}

.key {
  font-weight: 700;
  white-space: pre;
}
</style>
