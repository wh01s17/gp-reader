<script setup lang="ts">
import PopMenu from '../../ui/PopMenu.vue';
import StartIcon from '../../ui/StartIcon.vue';
import SongList from './SongList.vue';

defineEmits<{ pick: []; create: [] }>();
</script>

<template>
  <PopMenu label="Abrir" title="Abrir (O)" shortcut="open">
    <template #icon>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 18V6a1 1 0 0 1 1-1h5l2 2.5h7a1 1 0 0 1 1 1V11M3 18l3-7h15.5l-3 7.4a1 1 0 0 1-.9.6H4a1 1 0 0 1-1-1z" />
      </svg>
    </template>
    <template #default="{ open, close }">
      <div class="library">
        <div class="actions">
          <button type="button" @click="close(), $emit('pick')"><StartIcon name="open" />Elegir archivo</button>
          <button type="button" @click="close(), $emit('create')" title="Canción nueva"><StartIcon name="new" />Nueva</button>
        </div>
        <SongList v-if="open" class="list" @opened="close()" />
      </div>
    </template>
  </PopMenu>
</template>

<style scoped>
.library {
  width: 20.5rem;
  max-width: 100%;
}

.actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.5rem;
}

.actions > button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}

.list {
  margin-top: 0.75rem;
}
</style>
