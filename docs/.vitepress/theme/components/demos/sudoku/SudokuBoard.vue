<script setup lang="ts">
import { computed, onMounted, onUnmounted } from "vue";
import type { BoardTheme, PuzzleFull } from "./types";
import type { CellValue, Digit, NotesGrid } from "./engine/sudoku-engine";
import { DIFFICULTY_META } from "./difficulty";
import SudokuGrid from "./SudokuGrid.vue";

const props = defineProps<{
  puzzle: PuzzleFull;
  values: CellValue[];
  given: boolean[];
  notes: NotesGrid;
  selected: number;
  selectedCoord: string;
  conflicts: Set<number>;
  related: Set<number>;
  selectedDigit: number;
  failed: boolean;
  locked: boolean;
  keyboardPaused?: boolean;
  celebrating: boolean;
  isRepeat: boolean;
  theme: BoardTheme;
  submitWrong: Set<number>;
  submitEmpty: Set<number>;
}>();

const emit = defineEmits<{
  select: [index: number];
  digit: [d: Digit];
  erase: [];
  undo: [];
  toggleNotes: [];
  move: [dr: number, dc: number];
  "update:theme": [t: BoardTheme];
  submit: [];
}>();

const level = computed(() => DIFFICULTY_META[props.puzzle.difficulty]);

function onKey(e: KeyboardEvent) {
  if (props.locked || props.keyboardPaused) return;
  if (document.querySelector(".VPLocalSearchBox")) return;
  const tag = (e.target as HTMLElement | null)?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

  if (e.key === "ArrowUp") {
    e.preventDefault();
    emit("move", -1, 0);
  } else if (e.key === "ArrowDown") {
    e.preventDefault();
    emit("move", 1, 0);
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    emit("move", 0, -1);
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    emit("move", 0, 1);
  } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
    e.preventDefault();
    emit("erase");
  } else if (e.key === "n" || e.key === "N") {
    e.preventDefault();
    emit("toggleNotes");
  } else if (e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    emit("undo");
  } else if (e.key === "Enter" && !e.metaKey && !e.ctrlKey) {
    if (tag === "BUTTON" && !(e.target as HTMLElement).closest(".sudoku-grid")) return;
    e.preventDefault();
    emit("submit");
  } else if (/^[1-9]$/.test(e.key)) {
    e.preventDefault();
    emit("digit", Number(e.key) as Digit);
  }
}

onMounted(() => window.addEventListener("keydown", onKey));
onUnmounted(() => window.removeEventListener("keydown", onKey));

function toggleTheme() {
  emit("update:theme", props.theme === "light" ? "midnight" : "light");
}
</script>

<template>
  <section
    class="sudoku-board"
    :class="[`sudoku-board--${theme}`, { 'sudoku-board--failed': failed }]"
    aria-label="数独棋盘"
  >
    <header class="sudoku-board__head">
      <div class="sudoku-board__meta">
        <span class="sudoku-badge" :class="`sudoku-badge--${puzzle.difficulty}`">
          {{ level.zh }}<small>{{ level.en }}</small>
        </span>
        <span class="sudoku-board__source">
          {{ puzzle.sourceLabel }}<template v-if="puzzle.rating != null"> · 评分 {{ puzzle.rating }}</template>
        </span>
        <span v-if="isRepeat" class="sudoku-board__repeat">历史重玩</span>
      </div>

      <div class="sudoku-board__tools">
        <span v-if="!locked" class="sudoku-board__coord" aria-label="当前选中格坐标">{{ selectedCoord }}</span>
        <button
          type="button"
          class="sudoku-board__theme"
          :aria-pressed="theme === 'midnight'"
          :title="theme === 'light' ? '切换深空夜间棋盘' : '切换暖纸日间棋盘'"
          @click="toggleTheme"
        >
          <svg v-if="theme === 'light'" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
          </svg>
          <svg v-else viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </svg>
          {{ theme === "light" ? "夜间棋盘" : "日间棋盘" }}
        </button>
      </div>
    </header>

    <div class="sudoku-board__grid-wrap">
      <SudokuGrid
        :values="values"
        :given="given"
        :notes="notes"
        :selected="selected"
        :conflicts="conflicts"
        :related="related"
        :selected-digit="selectedDigit"
        :celebrating="celebrating"
        :locked="locked"
        :submit-wrong="submitWrong"
        :submit-empty="submitEmpty"
        @select="emit('select', $event)"
      />
    </div>
  </section>
</template>
