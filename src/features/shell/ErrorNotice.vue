<script setup lang="ts">
defineProps<{ message: string }>();
defineEmits<{ open: []; close: [] }>();
</script>

<template>
  <div class="notice" role="alert">
    <p class="message">{{ message }}</p>
    <button type="button" @click="$emit('open')">Elegir otro archivo</button>
    <button type="button" @click="$emit('close')">Cerrar</button>
  </div>
</template>

<style scoped>
.notice {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: var(--danger);
  color: var(--on-danger);
}

.message {
  flex: 1 1 20rem;
}

.notice button {
  color: var(--text);
}
</style>
