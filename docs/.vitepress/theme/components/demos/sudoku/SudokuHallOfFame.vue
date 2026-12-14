<script setup lang="ts">
import { computed } from "vue";
import hall from "../../../data/sudoku/hall-of-fame.json";
import { formatTimeShort } from "./composables/useSudokuRecords";

const props = defineProps<{
  globalBestMs: number | null;
}>();

const benchmark = computed(
  () => hall.speedRecords.find((r) => r.id === hall.benchmarkId) ?? hall.speedRecords[0]
);

const titleCounts = computed(() => {
  const counts = new Map<string, number>();
  for (const c of hall.champions) {
    counts.set(c.champion, (counts.get(c.champion) ?? 0) + 1);
  }
  return counts;
});

const scaleRows = computed(() => {
  const items: Array<{ id: string; label: string; sub: string; ms: number; isUser?: boolean }> =
    hall.speedRecords.map((r) => ({
      id: r.id,
      label: r.person,
      sub: `${r.label} · ${r.year}`,
      ms: r.timeMs,
    }));
  if (props.globalBestMs != null) {
    items.push({
      id: "user-best",
      label: "你的最快",
      sub: "本机个人最佳纪录",
      ms: props.globalBestMs,
      isUser: true,
    });
  }
  items.sort((a, b) => a.ms - b.ms);
  const maxMs = Math.max(1, ...items.map((x) => x.ms));
  return items.map((x) => ({
    ...x,
    pct: Math.max(8, Math.round((x.ms / maxMs) * 100)),
  }));
});

const gapCopy = computed(() => {
  if (props.globalBestMs == null || !benchmark.value) return null;
  const delta = props.globalBestMs - benchmark.value.timeMs;
  if (delta <= 0) {
    return "已追平或超越该标杆用时（难度与赛题口径不同，仅供趣味对照）。";
  }
  return `距 ${benchmark.value.person}（${formatTimeShort(benchmark.value.timeMs)}）还差 ${formatTimeShort(delta)}（难度与赛题不同，仅供趣味对照）。`;
});
</script>

<template>
  <section class="sudoku-hof" aria-label="世界数独名人堂">
    <div class="sudoku-hof__hero">
      <p class="sudoku-eyebrow">World Benchmark</p>
      <p v-if="gapCopy" class="sudoku-hof__summary">
        你的个人最快 <strong>{{ formatTimeShort(globalBestMs!) }}</strong>，{{ gapCopy }}
      </p>
      <p v-else class="sudoku-hof__summary">
        完成第一局后，你的个人最佳用时将自动加入下方标尺，与王诗瑶 2018 世锦赛纪录（54.44s）及吉尼斯标杆并排对照。
      </p>

      <ul class="sudoku-hof__scale" aria-label="用时标尺对比">
        <li
          v-for="row in scaleRows"
          :key="row.id"
          class="sudoku-hof__scale-row"
          :class="{ 'is-user': row.isUser }"
        >
          <div class="sudoku-hof__scale-meta">
            <strong>{{ row.label }}</strong>
            <span>{{ row.sub }}</span>
          </div>
          <div class="sudoku-hof__scale-track">
            <span class="sudoku-hof__scale-fill" :style="{ width: `${row.pct}%` }" />
          </div>
          <span class="sudoku-hof__scale-time">{{ formatTimeShort(row.ms) }}</span>
        </li>
      </ul>
    </div>

    <div class="sudoku-hof__section">
      <h4 class="sudoku-sheet__sub">WSC 历届世界冠军（2006–2025）</h4>
      <div class="sudoku-table-wrap">
        <table class="sudoku-table">
          <thead>
            <tr>
              <th scope="col">年份</th>
              <th scope="col">冠军</th>
              <th scope="col">举办地</th>
              <th scope="col">代表国家 / 地区</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in hall.champions" :key="c.year">
              <td class="is-mono">{{ c.year }}</td>
              <td>
                <strong>{{ c.champion }}</strong>
                <span
                  v-if="(titleCounts.get(c.champion) ?? 0) >= 2"
                  class="sudoku-hof__titles"
                  :title="`共夺得 ${titleCounts.get(c.champion)} 届个人冠军`"
                >
                  {{ titleCounts.get(c.champion) }}×
                </span>
              </td>
              <td>{{ c.location }}</td>
              <td>{{ c.country }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <ul v-if="hall.notes?.length" class="sudoku-hof__notes">
      <li v-for="note in hall.notes" :key="note">{{ note }}</li>
    </ul>
  </section>
</template>
