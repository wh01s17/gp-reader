<script setup lang="ts">
import { useSession } from '../../app/session';

const session = useSession();
const { store } = session;
</script>

<template>
  <div v-if="store.exporting !== null" class="notice">
    <label class="label">
      Exportando audio
      <progress class="bar" max="1" :value="store.exporting" />
    </label>
    <button type="button" @click="session.cancelExport()">Cancelar</button>
  </div>
</template>

<style scoped>
.notice {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 0.5rem 1rem;
}

.label {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 1rem;
}

.bar {
  flex: 1;
  height: 6px;
  accent-color: var(--text);
}
</style>
