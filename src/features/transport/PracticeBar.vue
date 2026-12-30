<script setup lang="ts">
import { computed } from 'vue';
import { useSession } from '../../app/session';
import SpeedControl from '../speed/SpeedControl.vue';
import SpeedNeck from '../speed/SpeedNeck.vue';
import LoopControl from './LoopControl.vue';
import PlaybackControls from './PlaybackControls.vue';
import PositionBar from './PositionBar.vue';
import TrainerControl from './TrainerControl.vue';

const session = useSession();
const { store } = session;
const target = computed(() => (store.trainerOn ? store.trainer : null));
</script>

<template>
  <section class="practice" aria-label="Controles de práctica">
    <PositionBar class="wide" />
    <SpeedNeck
      class="wide"
      :speed="store.speed"
      :target="target"
      @change="session.setSpeed"
      @nudge="session.nudgeSpeed"
    />
    <PlaybackControls />
    <SpeedControl />
    <LoopControl />
    <TrainerControl />
  </section>
</template>

<style scoped>
.practice {
  display: flex;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
  gap: 1rem 2.5rem;
  padding: 0.75rem 1rem 1rem;
}

.wide {
  flex: 1 0 100%;
}
</style>
