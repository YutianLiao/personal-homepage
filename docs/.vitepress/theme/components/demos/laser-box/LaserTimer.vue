<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";

const props = defineProps<{
  startedAt: number;
  running: boolean;
  finalMs: number | null;
}>();

const now = ref(Date.now());
let timer: ReturnType<typeof setInterval> | null = null;

function syncTimer() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  if (props.running) {
    now.value = Date.now();
    timer = setInterval(() => {
      now.value = Date.now();
    }, 100);
  }
}

watch(() => [props.running, props.startedAt], syncTimer, { immediate: true });
onMounted(syncTimer);
onUnmounted(() => {
  if (timer) clearInterval(timer);
});

const displayMs = computed(() => {
  if (props.finalMs !== null) return props.finalMs;
  if (!props.startedAt) return 0;
  return Math.max(0, now.value - props.startedAt);
});

const formatted = computed(() => {
  const totalTenths = Math.floor(displayMs.value / 100);
  const tenths = totalTenths % 10;
  const totalSec = Math.floor(totalTenths / 10);
  const sec = totalSec % 60;
  const min = Math.floor(totalSec / 60);
  return `${String(min).padStart(2, "0")}:${String(sec).padStart(2, "0")}.${tenths}`;
});
</script>

<template>
  <span class="laser-timer" aria-label="对局用时">{{ formatted }}</span>
</template>
