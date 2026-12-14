<script setup lang="ts">
import { computed } from "vue";
import type { Difficulty } from "./types";
import { DIFFICULTIES, DIFFICULTY_META } from "./difficulty";
import { formatTimeShort } from "./composables/useSudokuRecords";

const props = defineProps<{
  totalCompleted: number;
  globalBestMs: number | null;
  averageMs: number | null;
  byDifficulty: Record<Difficulty, number>;
  bestByDifficulty: Partial<Record<Difficulty, number>>;
  bankCounts?: Record<string, number>;
}>();

const rows = computed(() =>
  DIFFICULTIES.map((d) => ({
    key: d,
    zh: DIFFICULTY_META[d].zh,
    en: DIFFICULTY_META[d].en,
    count: props.byDifficulty[d] ?? 0,
    bank: props.bankCounts?.[d] ?? 0,
    best: props.bestByDifficulty[d] ?? null,
  }))
);

const maxDiffCount = computed(() =>
  Math.max(1, ...rows.value.map((r) => r.count))
);

function barWidth(count: number) {
  if (count === 0) return "0%";
  return `${Math.max(6, Math.round((count / maxDiffCount.value) * 100))}%`;
}
</script>

<template>
  <section class="sudoku-stats" aria-label="个人统计">
    <p v-if="totalCompleted === 0" class="sudoku-empty-note">
      完成第一局后，这里会自动统计你的累计解出题数、个人最快、平均最佳与四档难度分布。
    </p>

    <dl class="sudoku-stats__metrics">
      <div class="sudoku-stats__metric sudoku-stats__metric--primary">
        <dt>累计完成</dt>
        <dd>{{ totalCompleted }}<small>题</small></dd>
      </div>
      <div class="sudoku-stats__metric">
        <dt>全局最快</dt>
        <dd>{{ globalBestMs != null ? formatTimeShort(globalBestMs) : "—" }}</dd>
      </div>
      <div class="sudoku-stats__metric">
        <dt>平均最佳</dt>
        <dd>{{ averageMs != null ? formatTimeShort(averageMs) : "—" }}</dd>
      </div>
    </dl>

    <div class="sudoku-stats__breakdown">
      <h4 class="sudoku-sheet__sub">各难度分布与最快用时</h4>
      <ul class="sudoku-stats__bars">
        <li
          v-for="row in rows"
          :key="row.key"
          class="sudoku-stats__bar-row"
          :class="`sudoku-stats__bar-row--${row.key}`"
        >
          <div class="sudoku-stats__bar-head">
            <span class="sudoku-stats__bar-label">
              <span class="sudoku-badge" :class="`sudoku-badge--${row.key}`">
                {{ row.zh }}<small>{{ row.en }}</small>
              </span>
            </span>
            <span class="sudoku-stats__bar-meta">
              <span class="sudoku-stats__bar-best">
                {{ row.best != null ? `最快 ${formatTimeShort(row.best)}` : "尚无纪录" }}
              </span>
              <strong class="sudoku-stats__bar-count">
                {{ row.count }}<small v-if="row.bank"> / {{ row.bank.toLocaleString() }}</small>
              </strong>
            </span>
          </div>
          <div
            class="sudoku-stats__bar-track"
            role="img"
            :aria-label="`${row.zh} 已完成 ${row.count} 题`"
          >
            <span class="sudoku-stats__bar-fill" :style="{ width: barWidth(row.count) }" />
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>
