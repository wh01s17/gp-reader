<script setup lang="ts">
import PopMenu from '../../ui/PopMenu.vue';
import ClickOptions from './ClickOptions.vue';
</script>

<template>
  <PopMenu label="Subdivisión y acentos del metrónomo" aside>
    <template #icon>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-width="3" d="M12 5.5v.01M12 12v.01M12 18.5v.01" /></svg>
    </template>
    <template #default="{ open }">
      <ClickOptions v-if="open" />
    </template>
  </PopMenu>
</template>
