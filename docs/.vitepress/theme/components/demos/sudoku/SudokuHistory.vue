<script setup lang="ts">
import { computed, ref } from "vue";
import type { CompletionHistoryEntry, Difficulty } from "./types";
import type { SudokuStorageMode } from "./composables/sudoku-storage";
import { DIFFICULTIES, DIFFICULTY_META } from "./difficulty";
import { formatDurationHuman, formatStartTime } from "./composables/useSudokuRecords";

const props = defineProps<{
  entries: readonly CompletionHistoryEntry[];
  storageMode: SudokuStorageMode;
  linkedFileName: string | null;
  storageMessage: string;
  supportsFileSync: boolean;
}>();

const emit = defineEmits<{
  bindFile: [];
  bindNew: [];
  unbind: [];
  exportData: [];
  importData: [file: File, mode: "replace" | "merge"];
}>();

const importInput = ref<HTMLInputElement | null>(null);
const importMode = ref<"replace" | "merge">("merge");
const filterDiff = ref<Difficulty | "all">("all");

const filteredEntries = computed(() =>
  filterDiff.value === "all"
    ? props.entries
    : props.entries.filter((e) => e.difficulty === filterDiff.value)
);

function diffMeta(d: Difficulty) {
  return DIFFICULTY_META[d] ?? { zh: d, en: d };
}

function openImport(mode: "replace" | "merge") {
  importMode.value = mode;
  importInput.value?.click();
}

function onImportChange(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (file) emit("importData", file, importMode.value);
  input.value = "";
}
</script>

<template>
  <section class="sudoku-history" aria-label="历史记录与数据备份">
    <div class="sudoku-history__storage">
      <div class="sudoku-history__storage-head">
        <h4 class="sudoku-sheet__sub">数据存储与跨设备同步</h4>
        <span class="sudoku-history__mode-pill" :class="{ 'is-file': storageMode === 'file' }">
          {{ storageMode === "file" ? `文件同步${linkedFileName ? ` · ${linkedFileName}` : ""}` : "本地浏览器存储" }}
        </span>
      </div>
      <p class="sudoku-history__storage-copy">
        成绩默认保存在当前浏览器的本地存储中。你也可以导出 JSON 备份，或在 Chrome / Edge 中绑定 iCloud、Dropbox 目录下的 JSON 文件自动同步。
      </p>
      <p v-if="storageMessage" class="sudoku-history__storage-msg" role="status">{{ storageMessage }}</p>
      <div class="sudoku-history__storage-actions">
        <template v-if="supportsFileSync">
          <button type="button" class="sudoku-btn sudoku-btn--ghost sudoku-btn--sm" @click="emit('bindFile')">
            绑定已有文件
          </button>
          <button type="button" class="sudoku-btn sudoku-btn--ghost sudoku-btn--sm" @click="emit('bindNew')">
            新建同步文件
          </button>
          <button
            v-if="storageMode === 'file'"
            type="button"
            class="sudoku-btn sudoku-btn--ghost sudoku-btn--sm"
            @click="emit('unbind')"
          >
            解除绑定
          </button>
        </template>
        <button type="button" class="sudoku-btn sudoku-btn--ghost sudoku-btn--sm" @click="emit('exportData')">
          导出 JSON 备份
        </button>
        <button type="button" class="sudoku-btn sudoku-btn--ghost sudoku-btn--sm" @click="openImport('merge')">
          合并导入
        </button>
        <button type="button" class="sudoku-btn sudoku-btn--ghost sudoku-btn--sm" @click="openImport('replace')">
          覆盖导入
        </button>
      </div>
      <input
        ref="importInput"
        type="file"
        accept="application/json,.json"
        class="sudoku-history__file-input"
        tabindex="-1"
        aria-hidden="true"
        @change="onImportChange"
      />
    </div>

    <div class="sudoku-history__list-head">
      <h4 class="sudoku-sheet__sub">
        完成记录<span v-if="entries.length" class="sudoku-history__count">（{{ filteredEntries.length }}）</span>
      </h4>
      <div v-if="entries.length" class="sudoku-history__filters" role="group" aria-label="按难度筛选">
        <button
          type="button"
          class="sudoku-filter-chip"
          :class="{ 'is-active': filterDiff === 'all' }"
          @click="filterDiff = 'all'"
        >
          全部
        </button>
        <button
          v-for="d in DIFFICULTIES"
          :key="d"
          type="button"
          class="sudoku-filter-chip"
          :class="{ 'is-active': filterDiff === d }"
          @click="filterDiff = d"
        >
          {{ DIFFICULTY_META[d].zh }}
        </button>
      </div>
    </div>

    <p v-if="entries.length === 0" class="sudoku-empty-note">
      成功提交第一局后，这里会记录每次挑战的开始时间、用时与难度等级。
    </p>
    <p v-else-if="filteredEntries.length === 0" class="sudoku-empty-note">
      当前难度下还没有完成记录。
    </p>
    <div v-else class="sudoku-table-wrap">
      <table class="sudoku-table">
        <thead>
          <tr>
            <th scope="col">开始时间</th>
            <th scope="col">用时</th>
            <th scope="col">难度</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in filteredEntries" :key="row.id">
            <td>{{ formatStartTime(row.startedAt) }}</td>
            <td class="is-mono">{{ formatDurationHuman(row.durationMs) }}</td>
            <td>
              <span class="sudoku-badge" :class="`sudoku-badge--${row.difficulty}`">
                {{ diffMeta(row.difficulty).zh }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
