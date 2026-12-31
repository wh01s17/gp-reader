<script setup lang="ts">
import { useTemplateRef } from 'vue';
import AppDialog from '../../ui/AppDialog.vue';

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
      ['T', 'Afinador'],
    ],
  },
  {
    title: 'Ver y abrir',
    keys: [
      ['F', 'Mástil'],
      ['K', 'Teclado'],
      ['E', 'Escala'],
      ['A', 'Acorde que suena'],
      ['P', 'Partitura'],
      ['Mayús + O', 'Orquesta: todos los instrumentos'],
      ['G', 'Mapa de la canción'],
      ['Mayús + F', 'Pantalla completa'],
      ['O', 'Abrir'],
      [',  .', 'Pestaña anterior o siguiente'],
      ['Mayús + W', 'Cerrar la pestaña'],
      ['Ctrl + P', 'Imprimir'],
      ['Ctrl + S', 'Guardar como .gp'],
      ['?', 'Esta ayuda'],
    ],
  },
  {
    title: 'Editar',
    keys: [
      ['Mayús + E', 'Empezar o terminar de editar'],
      ['0 a 9', 'Traste; dos cifras seguidas para el 10 o más. En la batería, un golpe'],
      ['←  →', 'Tiempo anterior o siguiente'],
      ['↑  ↓', 'Cuerda, o línea de la partitura'],
      ['Alt + ↑  ↓', 'Pasar a otra cuerda; en la partitura, medio tono; en la batería, otro golpe'],
      ['A a G', 'En la partitura: escribir La, Si, Do, Re, Mi, Fa, Sol'],
      ['Enter', 'En la partitura: escribir la nota del cursor'],
      ['#', 'En la partitura: sostenido'],
      ['−  +', 'Figura más larga o más corta'],
      ['.', 'Puntillo'],
      ['/', 'Tresillo'],
      ['R', 'Silencio'],
      ['L', 'Ligar con la anterior'],
      ['Q', 'Siguiente voz del pentagrama'],
      ['Mayús + ← →', 'Elegir varios tiempos'],
      ['Ctrl + A', 'Elegir todo el instrumento'],
      ['Supr', 'Borrar la nota'],
      ['Ctrl + Supr', 'Borrar el tiempo'],
      ['H', 'Ligado (hammer-on o pull-off)'],
      ['S', 'Slide ligado; con Alt, slide'],
      ['B', 'Bend'],
      ['V', 'Vibrato'],
      ['I', 'Dejar sonar'],
      ['P', 'Palm mute'],
      ['X', 'Nota muerta'],
      ['O', 'Nota fantasma'],
      ['G', 'Apoyatura; en la partitura, la nota Sol'],
      ['Insert', 'Insertar un tiempo'],
      ['Ctrl + Insert', 'Insertar un compás'],
      ['→ al final', 'Agregar un compás'],
      ['Ctrl + C / X', 'Copiar o cortar los compases elegidos'],
      ['Ctrl + V', 'Pegar compases encima'],
      ['[ y ]', 'Empezar y terminar una repetición'],
      ['Ctrl + Z', 'Deshacer'],
      ['Ctrl + Y', 'Rehacer'],
      ['Alt + −  +  0', 'Velocidad, mientras editas'],
    ],
  },
] as const;

const dialog = useTemplateRef<InstanceType<typeof AppDialog>>('dialog');
defineExpose({ show: () => dialog.value?.show() });
</script>

<template>
  <AppDialog ref="dialog" title="Atajos de teclado" width="56rem">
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
  </AppDialog>
</template>

<style scoped>
.groups {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: 1.5rem 2.5rem;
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
