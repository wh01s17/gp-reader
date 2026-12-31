<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import { sectionAt } from '../../domain/sections';
import type { PlayedBar } from '../../domain/types';

const props = defineProps<{ bars: PlayedBar[] }>();
const session = useSession();
const { store } = session;
const current = computed(() => sectionAt(store.info?.sections ?? [], store.bar));

/** En orden de reproducción: una sección dentro de una repetición sale cada vez que suena. */
const marks = computed(() => {
  const total = props.bars.at(-1)?.end ?? 1;
  const starts = props.bars.flatMap((bar) => {
    const section = store.info?.sections.find((s) => s.start === bar.barIndex);
    return section ? [{ section, tick: bar.start }] : [];
  });
  return starts.map((mark, i) => ({
    ...mark,
    left: `${(mark.tick / total) * 100}%`,
    width: `${(((starts[i + 1]?.tick ?? total) - mark.tick) / total) * 100}%`,
  }));
});
</script>

<template>
  <div class="strip" role="group" aria-label="Secciones">
    <button
      v-for="mark in marks"
      :key="mark.tick"
      type="button"
      class="mark"
      :style="{ left: mark.left, width: mark.width }"
      :aria-current="mark.section === current || undefined"
      :title="`${mark.section.name}: compases ${mark.section.start + 1} a ${mark.section.end + 1}. Con L se repite`"
      @click="session.goToSection(mark.section, mark.tick)"
    >
      {{ mark.section.name }}
    </button>
  </div>
</template>

<style scoped>
.strip {
  position: relative;
  height: 1.625rem;
}

.mark {
  position: absolute;
  height: 100%;
  padding: 0 0.375rem;
  overflow: hidden;
  border-left: 1px solid var(--line);
  border-radius: 0;
  background: none;
  color: var(--text-dim);
  font-size: var(--small);
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* En un teléfono la reemplaza la lista. */
@media (max-width: 760px), (max-height: 430px) {
  .strip {
    display: none;
  }
}

.mark[aria-current] {
  color: var(--text);
  font-weight: 700;
}
</style>
