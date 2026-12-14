<script setup lang="ts">
import type { Digit } from "./engine/sudoku-engine";

const props = defineProps<{
  noteMode: boolean;
  canUndo: boolean;
  /** remaining[d] = how many more of digit d can still be placed (index 1–9). */
  remaining: number[];
  selectedDigit: number;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  digit: [d: Digit];
  erase: [];
  undo: [];
  toggleNotes: [];
}>();

const digits: Digit[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function left(d: Digit) {
  return Math.max(0, props.remaining[d] ?? 0);
}
</script>

<template>
  <div class="sudoku-keypad" role="group" aria-label="数字键盘">
    <div class="sudoku-keypad__digits">
      <button
        v-for="d in digits"
        :key="d"
        type="button"
        class="sudoku-keypad__digit"
        :class="{
          'is-done': left(d) === 0,
          'is-match': selectedDigit === d,
          'is-notes': noteMode,
        }"
        :disabled="disabled"
        :aria-label="`${noteMode ? '标记候选' : '填入'} ${d}，还剩 ${left(d)} 个`"
        @click="emit('digit', d)"
      >
        <span class="sudoku-keypad__num">{{ d }}</span>
        <span class="sudoku-keypad__left" aria-hidden="true">{{ left(d) === 0 ? "✓" : left(d) }}</span>
      </button>
    </div>
    <div class="sudoku-keypad__tools">
      <button
        type="button"
        class="sudoku-keypad__tool"
        :class="{ 'is-on': noteMode }"
        :disabled="disabled"
        :aria-pressed="noteMode"
        title="笔记模式（N）"
        @click="emit('toggleNotes')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" /></svg>
        笔记<small>{{ noteMode ? "开" : "关" }}</small>
      </button>
      <button
        type="button"
        class="sudoku-keypad__tool"
        :disabled="disabled"
        title="擦除（Backspace）"
        @click="emit('erase')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9l-6-7 6-7ZM12 9l5 6M17 9l-5 6" /></svg>
        擦除
      </button>
      <button
        type="button"
        class="sudoku-keypad__tool"
        :disabled="disabled || !canUndo"
        title="撤销（⌘/Ctrl + Z）"
        @click="emit('undo')"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" /></svg>
        撤销
      </button>
    </div>
  </div>
</template>
