<script lang="ts">
export interface MenuItem {
  label: string;
  /** Un solo trazo, en 24 × 24. */
  icon: string;
  keys?: string;
  title?: string;
  /** Encendido o apagado, si es algo que se marca. */
  checked?: boolean;
  disabled?: boolean;
  run: () => void;
}
</script>

<script setup lang="ts">
import { computed } from 'vue';
import PopMenu from './PopMenu.vue';

/** Un menú de una barra, con su nombre. `null` separa grupos. */
const props = defineProps<{ label: string; items: readonly (MenuItem | null)[] }>();
/** Si alguno se marca, todos dejan ese lugar para quedar alineados. */
const checks = computed(() => props.items.some((item) => item?.checked !== undefined));
</script>

<template>
  <PopMenu solid flat menu :label="label">
    <template #icon>{{ label }}</template>
    <template #default="{ close }">
      <div class="menu" role="menu" :aria-label="label">
        <template v-for="(item, i) in items" :key="i">
          <hr v-if="!item" />
          <button
            v-else
            type="button"
            class="item"
            :role="item.checked === undefined ? 'menuitem' : 'menuitemcheckbox'"
            :aria-checked="item.checked"
            :disabled="item.disabled"
            :title="item.title"
            @click="close(), item.run()"
          >
            <svg v-if="checks" class="check" viewBox="0 0 24 24" aria-hidden="true"><path v-if="item.checked" d="m5 12.5 4.5 4.5L19 7" /></svg>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="item.icon" /></svg>
            {{ item.label }}<kbd v-if="item.keys" aria-hidden="true">{{ item.keys }}</kbd>
          </button>
        </template>
      </div>
    </template>
  </PopMenu>
</template>

<style scoped>
.menu {
  display: grid;
  min-width: 15rem;
}

.item {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  height: 2.125rem;
  padding: 0 0.5rem;
  background: none;
  text-align: start;
  white-space: nowrap;
}

.item svg {
  flex: none;
  width: 1.25rem;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.item .check {
  width: 1rem;
  stroke-width: 2.5;
}

.item:focus-visible {
  outline-offset: -2px;
}

.item kbd {
  margin-inline-start: auto;
  padding-inline-start: 2rem;
  color: var(--text-dim);
  font: inherit;
  font-size: var(--small);
}

.item:disabled kbd {
  color: inherit;
}

hr {
  width: 100%;
  margin: 0.375rem 0;
  border: 0;
  border-top: 1px solid var(--surface-hover);
}
</style>
