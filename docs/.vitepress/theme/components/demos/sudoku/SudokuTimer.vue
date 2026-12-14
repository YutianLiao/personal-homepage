<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { formatTime } from "./composables/useSudokuRecords";

const props = defineProps<{
  startedAt: number | null;
  running: boolean;
  finalMs?: number | null;
}>();

const displayMs = ref(0);
let timerId: ReturnType<typeof setInterval> | null = null;

function stop() {
  if (timerId !== null) {
    clearInterval(timerId);
    timerId = null;
  }
}

function sync() {
  if (props.running && props.startedAt !== null) {
    displayMs.value = Math.max(0, Date.now() - props.startedAt);
  } else if (props.finalMs != null) {
    displayMs.value = props.finalMs;
  } else {
    displayMs.value = 0;
  }
}

function start() {
  stop();
  sync();
  if (props.running && props.startedAt !== null) {
    timerId = setInterval(sync, 100);
  }
}

watch(
  () => [props.running, props.startedAt, props.finalMs] as const,
  () => start(),
  { immediate: true }
);

onMounted(start);
onBeforeUnmount(stop);
</script>

<template>
  <time
    v-if="running"
    class="sudoku-arena__timer"
    :datetime="`PT${Math.floor(displayMs / 1000)}S`"
  >
    {{ formatTime(displayMs) }}
  </time>
  <time
    v-else-if="finalMs != null"
    class="sudoku-arena__timer sudoku-arena__timer--done"
    :datetime="`PT${Math.floor(finalMs / 1000)}S`"
  >
    {{ formatTime(finalMs) }}
  </time>
  <span
    v-else
    class="sudoku-arena__timer sudoku-arena__timer--placeholder"
    aria-hidden="true"
  >
    00:00.00
  </span>
</template>
