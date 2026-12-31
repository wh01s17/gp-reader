<script setup lang="ts">
import { useSession } from '../../app/session';
import PopMenu from '../../ui/PopMenu.vue';

/** Pregunta antes de borrar, y separa lo de ahora de lo que ya se había guardado antes. */
const session = useSession();
const { store } = session;
</script>

<template>
  <PopMenu label="Descartar y salir" title="Salir sin guardar los cambios" solid>
    <template #icon>Descartar y salir</template>
    <template #default="{ close }">
      <div class="confirm">
        <p v-if="store.edit?.changed">La canción queda como estaba al empezar a editar.</p>
        <button v-if="store.edit?.changed" type="button" @click="close(), session.discardEdits()">Descartar los cambios de ahora</button>
        <button v-else type="button" @click="close(), session.discardEdits()">Salir sin cambiar nada</button>
        <p class="all">También puedes quitar todo lo que le has cambiado, incluso otros días.</p>
        <button type="button" @click="close(), session.revertEdits()">Volver al archivo original</button>
      </div>
    </template>
  </PopMenu>
</template>

<style scoped>
.confirm {
  display: grid;
  gap: 0.5rem;
  width: 18rem;
  max-width: 100%;
}

.all {
  margin-top: 0.75rem;
}
</style>
