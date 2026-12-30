<script setup lang="ts">
import { computed } from 'vue';
import { finishOf, finishVariables, type NeckStyle } from '../../domain/neckFinish';
import { themeOf } from '../../domain/themes';
import { usePracticeStore } from '../../store/practice';
import NeckBoard from '../instruments/NeckBoard.vue';
import NeckStrings from '../instruments/NeckStrings.vue';
import { neckGeometry } from '../instruments/neckGeometry';

const props = defineProps<{ id: NeckStyle }>();
const store = usePracticeStore();
const finish = computed(() => finishOf(props.id));
/** Se dibuja el mástil de verdad y se muestra un trozo. */
const neck = neckGeometry(760, 118, 6, 24, false);
const colors = computed(() => finishVariables(finish.value, themeOf(store.theme).speed));
</script>

<template>
  <svg class="sample-neck" viewBox="30 0 176 98" preserveAspectRatio="xMinYMid slice" :style="colors">
    <NeckBoard :neck="neck" :finish="finish" />
    <NeckStrings :neck="neck" :finish="finish" :colored="id === 'strings'" />
  </svg>
</template>

<style scoped>
.sample-neck {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
