<script setup lang="ts">
import { useSession } from '../../app/session';

const session = useSession();
const { store } = session;
</script>

<template>
  <div v-if="store.saveMessage" class="notice" role="status">
    <p>{{ store.saveMessage }}</p>
    <button type="button" @click="session.dismissSaveMessage()">Entendido</button>
  </div>
</template>

<style scoped>
.notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.5rem 1rem;
}
</style>
