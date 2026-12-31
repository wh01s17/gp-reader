<script setup lang="ts">
import { useSession } from '../../app/session';
import QuickNumber from '../../ui/QuickNumber.vue';

const session = useSession();
const { store } = session;
</script>

<template>
  <QuickNumber
    :text="`Compás ${store.bar + 1} de ${store.info?.barCount}`"
    title="Ir a un compás"
    label="Ir al compás"
    confirm="Confirmar salto"
    before="Compás"
    :value="store.bar + 1"
    :min="1"
    :max="store.info?.barCount"
    :disabled="!store.ready"
    @commit="session.goToBar($event - 1)"
  />
</template>
