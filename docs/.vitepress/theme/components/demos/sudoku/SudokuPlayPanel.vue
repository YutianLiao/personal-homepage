<script setup lang="ts">
import { computed } from "vue";
import type { CompleteResult } from "./types";
import type { Digit } from "./engine/sudoku-engine";
import { DIFFICULTY_META } from "./difficulty";
import { formatTime } from "./composables/useSudokuRecords";
import SudokuTimer from "./SudokuTimer.vue";
import SudokuKeypad from "./SudokuKeypad.vue";

const props = defineProps<{
  startedAt: number | null;
  running: boolean;
  finalMs: number | null;
  filledCount: number;
  remaining: number[];
  selectedDigit: number;
  selectedCoord: string;
  noteMode: boolean;
  canUndo: boolean;
  conflictCount: number;
  finished: boolean;
  failed: boolean;
  result: CompleteResult | null;
  wrongCount: number;
  emptyCount: number;
  notice: string;
  busy?: boolean;
}>();

const emit = defineEmits<{
  digit: [d: Digit];
  erase: [];
  undo: [];
  toggleNotes: [];
  submit: [];
  abandon: [];
  retry: [];
  playAgain: [];
  backToLobby: [];
}>();

const emptyCells = computed(() => 81 - props.filledCount);
const progressPct = computed(() => Math.round((props.filledCount / 81) * 100));
const locked = computed(() => props.finished || props.failed);
</script>

<template>
  <aside class="sudoku-panel" aria-label="对局控制面板">
    <section class="sudoku-panel__clock">
      <div class="sudoku-panel__clock-head">
        <span class="sudoku-panel__label">对局用时</span>
        <span v-if="!locked" class="sudoku-panel__coord">{{ selectedCoord }}</span>
      </div>
      <SudokuTimer :started-at="startedAt" :running="running" :final-ms="finalMs" />
      <div
        class="sudoku-progress"
        role="progressbar"
        aria-label="填写进度"
        :aria-valuenow="filledCount"
        aria-valuemin="0"
        aria-valuemax="81"
      >
        <span class="sudoku-progress__bar" :style="{ width: `${progressPct}%` }" />
      </div>
      <p class="sudoku-panel__progress">
        <span>已填 <strong>{{ filledCount }}</strong> / 81 格</span>
        <span v-if="conflictCount > 0" class="sudoku-panel__conflicts">{{ conflictCount }} 处冲突</span>
        <span v-else-if="!locked" class="sudoku-panel__pct">{{ progressPct }}%</span>
      </p>
    </section>

    <template v-if="!locked">
      <SudokuKeypad
        :note-mode="noteMode"
        :can-undo="canUndo"
        :remaining="remaining"
        :selected-digit="selectedDigit"
        @digit="emit('digit', $event)"
        @erase="emit('erase')"
        @undo="emit('undo')"
        @toggle-notes="emit('toggleNotes')"
      />

      <div class="sudoku-panel__submit">
        <button
          type="button"
          class="sudoku-btn sudoku-btn--primary sudoku-btn--block"
          :class="{ 'is-soft': emptyCells > 0 }"
          @click="emit('submit')"
        >
          {{ emptyCells > 0 ? `提交答案 · 还差 ${emptyCells} 格` : "提交验证答案" }}
        </button>
        <p class="sudoku-panel__note" :class="{ 'is-notice': notice }" aria-live="polite">
          {{ notice || "每局仅一次提交校验机会，填满 81 格后可按 Enter 或点击提交。" }}
        </p>
      </div>

      <div class="sudoku-panel__foot">
        <span class="sudoku-panel__shortcuts">
          <kbd>N</kbd> 笔记 · <kbd>⌫</kbd> 擦除 · <kbd>⌘Z</kbd> 撤销
        </span>
        <button type="button" class="sudoku-link sudoku-panel__abandon" @click="emit('abandon')">
          放弃本局
        </button>
      </div>
    </template>

    <section
      v-else-if="finished && result"
      class="sudoku-result sudoku-result--success"
      aria-live="polite"
    >
      <p class="sudoku-result__eyebrow">{{ result.isNewBest ? "New Personal Best · 新纪录" : "Solved · 挑战完成" }}</p>
      <p class="sudoku-result__title">
        {{ result.isNewBest ? "刷新了这道题的最佳用时" : "81 格校验全部正确" }}
      </p>
      <dl class="sudoku-result__facts">
        <div>
          <dt>本次用时</dt>
          <dd>{{ formatTime(result.timeMs) }}</dd>
        </div>
        <div v-if="result.previousBestMs != null">
          <dt>{{ result.isNewBest ? "此前最佳" : "本题最佳" }}</dt>
          <dd>{{ formatTime(result.previousBestMs) }}</dd>
        </div>
        <div>
          <dt>难度</dt>
          <dd>{{ DIFFICULTY_META[result.puzzle.difficulty].zh }} · {{ DIFFICULTY_META[result.puzzle.difficulty].en }}</dd>
        </div>
      </dl>
      <div class="sudoku-result__actions">
        <button
          type="button"
          class="sudoku-btn sudoku-btn--primary sudoku-btn--block"
          :disabled="busy"
          @click="emit('playAgain')"
        >
          再来一题
        </button>
        <button type="button" class="sudoku-btn sudoku-btn--ghost sudoku-btn--block" @click="emit('backToLobby')">
          返回大厅
        </button>
      </div>
    </section>

    <section v-else class="sudoku-result sudoku-result--fail" role="alert">
      <p class="sudoku-result__eyebrow">Verification Failed · 未通过</p>
      <p class="sudoku-result__title">共有 {{ wrongCount }} 格与唯一解不符</p>
      <p class="sudoku-result__copy">
        左侧棋盘已用红框标出错误格<template v-if="emptyCount > 0">、黄框标出空格</template>。本局计时已停止，不写入成绩。
      </p>
      <div class="sudoku-result__actions">
        <button type="button" class="sudoku-btn sudoku-btn--primary sudoku-btn--block" @click="emit('retry')">
          重新挑战本题
        </button>
        <button type="button" class="sudoku-btn sudoku-btn--ghost sudoku-btn--block" @click="emit('backToLobby')">
          返回大厅
        </button>
      </div>
    </section>
  </aside>
</template>
