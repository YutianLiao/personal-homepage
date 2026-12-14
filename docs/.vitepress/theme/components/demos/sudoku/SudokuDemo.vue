<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute, withBase } from "vitepress";
import "./sudoku.css";
import type { BoardTheme, CompleteResult, DemoPhase, Difficulty } from "./types";
import { useSudokuAuth } from "./composables/useSudokuAuth";
import { useSudokuGame } from "./composables/useSudokuGame";
import { useSudokuPuzzles } from "./composables/useSudokuPuzzles";
import { useSudokuRecords } from "./composables/useSudokuRecords";
import SudokuLogin from "./SudokuLogin.vue";
import SudokuLobby from "./SudokuLobby.vue";
import SudokuBoard from "./SudokuBoard.vue";
import SudokuPlayPanel from "./SudokuPlayPanel.vue";
import SudokuHallOfFame from "./SudokuHallOfFame.vue";
import SudokuStats from "./SudokuStats.vue";
import SudokuHistory from "./SudokuHistory.vue";
import SudokuConfetti from "./SudokuConfetti.vue";

type ArenaPanel = "hof" | "stats" | "history";

const { authenticated, isGuest, logout, refresh: refreshAuth } = useSudokuAuth();
const game = useSudokuGame();
const puzzles = useSudokuPuzzles();
const recordsApi = useSudokuRecords();
const route = useRoute();

const {
  puzzle: activePuzzle,
  given,
  values,
  notes,
  selected,
  noteMode,
  elapsedMs,
  finished,
  failed,
  celebrating,
  isRepeat,
  submitWrong,
  submitEmpty,
  locked,
  conflicts,
  conflictCount,
  related,
  selectedDigit,
  selectedCoord,
  canUndo,
  filledCount,
  remaining,
  isPlaying,
  startedAt,
} = game;

const {
  totalCompleted,
  globalBestMs,
  averageMs,
  byDifficulty,
  bestByDifficulty,
  completedIds,
  completionHistory,
  storageMode,
  linkedFileName,
  storageMessage,
  supportsFileSync,
  getRecord,
  recordCompletion,
  pickRandomCompletedId,
  refresh: refreshRecords,
  bindSyncFile,
  bindNewSyncFile,
  unbindSyncFile,
  exportData,
  importData,
} = recordsApi;

const phase = ref<DemoPhase>("login");
const theme = ref<BoardTheme>("light");
const busy = ref(false);
const statusMsg = ref("");
const submitNotice = ref("");
const lastDifficulty = ref<Difficulty | "all">("all");
const completeResult = ref<CompleteResult | null>(null);
const showAbandonConfirm = ref(false);
const showConfetti = ref(false);
const activePanel = ref<ArenaPanel | null>(null);

let noticeTimer: ReturnType<typeof setTimeout> | null = null;
let confettiTimer: ReturnType<typeof setTimeout> | null = null;

const PANEL_TABS: { id: ArenaPanel; label: string }[] = [
  { id: "hof", label: "名人堂" },
  { id: "stats", label: "个人统计" },
  { id: "history", label: "历史与备份" },
];

function closePanel() {
  activePanel.value = null;
}

function openPanel(panel: ArenaPanel) {
  activePanel.value = panel;
}

const puzzleCount = computed(() => puzzles.index.value?.total ?? 0);
const bankCounts = computed(() => puzzles.index.value?.difficulties);
const keyboardPaused = computed(() => Boolean(activePanel.value || showAbandonConfirm.value));

function clearNotice() {
  submitNotice.value = "";
  if (noticeTimer) {
    clearTimeout(noticeTimer);
    noticeTimer = null;
  }
}

function flashNotice(msg: string) {
  submitNotice.value = msg;
  if (noticeTimer) clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    submitNotice.value = "";
    noticeTimer = null;
  }, 3600);
}

onMounted(async () => {
  refreshAuth();
  await refreshRecords();
  if (authenticated.value) phase.value = "lobby";
  try {
    await puzzles.ensureIndex();
  } catch {
    statusMsg.value = "题库索引加载失败，请运行 npm run prepare:sudoku";
  }
  window.addEventListener("beforeunload", onBeforeUnload);
  window.addEventListener("keydown", onDocumentKeydown);
});

watch(authenticated, (ok) => {
  if (!ok) {
    game.reset();
    clearNotice();
    phase.value = "login";
  } else if (phase.value === "login") {
    phase.value = "lobby";
  }
});

watch(
  () => route.path,
  () => {
    if (isPlaying.value) {
      game.reset();
      clearNotice();
      phase.value = "lobby";
      completeResult.value = null;
      showConfetti.value = false;
    }
  }
);

watch(celebrating, (on) => {
  showConfetti.value = on;
  if (confettiTimer) clearTimeout(confettiTimer);
  if (on) {
    confettiTimer = setTimeout(() => {
      showConfetti.value = false;
      confettiTimer = null;
    }, 3200);
  }
});

watch(filledCount, () => {
  if (submitNotice.value) clearNotice();
});

function onBeforeUnload() {
  if (isPlaying.value) game.reset();
}

function onDocumentKeydown(e: KeyboardEvent) {
  if (e.key !== "Escape") return;
  if (showAbandonConfirm.value) {
    showAbandonConfirm.value = false;
    return;
  }
  if (activePanel.value) {
    activePanel.value = null;
  }
}

onUnmounted(() => {
  window.removeEventListener("beforeunload", onBeforeUnload);
  window.removeEventListener("keydown", onDocumentKeydown);
  if (noticeTimer) clearTimeout(noticeTimer);
  if (confettiTimer) clearTimeout(confettiTimer);
  game.reset();
});

async function handleSubmit() {
  if (!activePuzzle.value || locked.value) return;
  const emptyLeft = 81 - filledCount.value;
  if (emptyLeft > 0) {
    game.selectFirstEmpty();
    flashNotice(`还有 ${emptyLeft} 格未填写，已定位到下一个空格——请填满 81 格后再提交。`);
    return;
  }
  clearNotice();
  const result = game.submit();
  if (result === "success") {
    const puzzle = activePuzzle.value;
    const timeMs = elapsedMs.value;
    const { isNewBest, previousBestMs } = await recordCompletion(
      puzzle,
      timeMs,
      startedAt.value
    );
    completeResult.value = { timeMs, isNewBest, previousBestMs, puzzle };
    phase.value = "completed";
    showConfetti.value = true;
  }
}

async function startNew(difficulty: Difficulty | "all") {
  busy.value = true;
  statusMsg.value = "";
  clearNotice();
  lastDifficulty.value = difficulty;
  try {
    const { puzzle, repeat } = await puzzles.pickNewPuzzle(
      difficulty,
      completedIds.value
    );
    game.start(puzzle, repeat);
    completeResult.value = null;
    showConfetti.value = false;
    phase.value = "playing";
  } catch (e) {
    statusMsg.value = e instanceof Error ? e.message : "出题失败";
  } finally {
    busy.value = false;
  }
}

async function startHistory() {
  busy.value = true;
  statusMsg.value = "";
  clearNotice();
  try {
    const id = pickRandomCompletedId();
    if (!id) {
      statusMsg.value = "还没有已完成的题目";
      return;
    }
    const prev = getRecord(id);
    const puzzle = await puzzles.loadPuzzleById(id, prev?.difficulty);
    if (!puzzle) {
      statusMsg.value = "找不到该历史题目的题库数据";
      return;
    }
    game.start(puzzle, true);
    completeResult.value = null;
    showConfetti.value = false;
    phase.value = "playing";
  } catch (e) {
    statusMsg.value = e instanceof Error ? e.message : "历史挑战失败";
  } finally {
    busy.value = false;
  }
}

function requestAbandon() {
  showAbandonConfirm.value = true;
}

function confirmAbandon() {
  showAbandonConfirm.value = false;
  clearNotice();
  game.reset();
  completeResult.value = null;
  showConfetti.value = false;
  phase.value = "lobby";
}

function cancelAbandon() {
  showAbandonConfirm.value = false;
}

function backToLobby() {
  clearNotice();
  game.reset();
  completeResult.value = null;
  showConfetti.value = false;
  phase.value = "lobby";
}

function retryAfterFail() {
  clearNotice();
  game.retrySamePuzzle();
  completeResult.value = null;
  phase.value = "playing";
}

async function playAgain() {
  await startNew(lastDifficulty.value);
}

function onLogout() {
  clearNotice();
  game.reset();
  logout();
}
</script>

<template>
  <div class="sudoku-app">
    <SudokuConfetti :active="showConfetti" />

    <!-- Phase 1: Gate / Guest entry -->
    <SudokuLogin
      v-if="!authenticated"
      :puzzle-count="puzzleCount"
      @success="phase = 'lobby'"
    />

    <!-- Phase 2 & 3: Editorial Sudoku Workspace -->
    <div v-else class="sudoku-workspace">
      <header class="sudoku-topbar">
        <div class="sudoku-topbar__brand">
          <div class="sudoku-crumb-row">
            <a :href="withBase('/demos/')" class="sudoku-crumb">← Demo 总览</a>
            <span class="sudoku-crumb-sep" aria-hidden="true">/</span>
            <span class="sudoku-eyebrow">Interactive Demo · Logic Puzzle</span>
          </div>
          <div class="sudoku-topbar__title-row">
            <h1 class="sudoku-topbar__title site-page-title">Sudoku Lab</h1>
            <span class="sudoku-session-pill" :class="{ 'is-guest': isGuest }">
              {{ isGuest ? "访客试玩" : "已解锁" }}
            </span>
          </div>
        </div>

        <nav class="sudoku-topbar__nav" aria-label="数独辅助面板">
          <button
            v-for="tab in PANEL_TABS"
            :key="tab.id"
            type="button"
            class="sudoku-nav-btn"
            :class="{ 'is-active': activePanel === tab.id }"
            @click="openPanel(tab.id)"
          >
            {{ tab.label }}
          </button>
          <button type="button" class="sudoku-nav-btn sudoku-nav-btn--quiet" @click="onLogout">
            退出
          </button>
        </nav>
      </header>

      <p v-if="statusMsg" class="sudoku-alert" role="status">{{ statusMsg }}</p>

      <!-- Lobby -->
      <SudokuLobby
        v-if="phase === 'lobby'"
        :completed-count="totalCompleted"
        :puzzle-count="puzzleCount"
        :bank-counts="bankCounts"
        :by-difficulty="byDifficulty"
        :best-by-difficulty="bestByDifficulty"
        :global-best-ms="globalBestMs"
        :average-ms="averageMs"
        :loading="busy || puzzles.loading.value"
        :initial-difficulty="lastDifficulty"
        @new-challenge="startNew"
        @history-challenge="startHistory"
        @open-records="openPanel('history')"
        @open-hof="openPanel('hof')"
      />

      <!-- Playing & Completed: 2-column focus desk -->
      <div v-else-if="activePuzzle" class="sudoku-arena">
        <SudokuBoard
          :puzzle="activePuzzle"
          :values="values"
          :given="given"
          :notes="notes"
          :selected="selected"
          :selected-coord="selectedCoord"
          :conflicts="conflicts"
          :related="related"
          :selected-digit="selectedDigit"
          :failed="failed"
          :locked="locked"
          :keyboard-paused="keyboardPaused"
          :celebrating="celebrating"
          :is-repeat="isRepeat"
          :theme="theme"
          :submit-wrong="submitWrong"
          :submit-empty="submitEmpty"
          @update:theme="theme = $event"
          @select="game.selectCell"
          @digit="game.applyDigit"
          @erase="game.erase"
          @undo="game.undoMove"
          @toggle-notes="game.toggleNoteMode"
          @move="(dr, dc) => game.moveSelection(dr, dc)"
          @submit="handleSubmit"
        />

        <SudokuPlayPanel
          :started-at="startedAt"
          :running="isPlaying"
          :final-ms="locked ? elapsedMs : null"
          :filled-count="filledCount"
          :remaining="remaining"
          :selected-digit="selectedDigit"
          :selected-coord="selectedCoord"
          :note-mode="noteMode"
          :can-undo="canUndo"
          :conflict-count="conflictCount"
          :finished="finished"
          :failed="failed"
          :result="completeResult"
          :wrong-count="submitWrong.size"
          :empty-count="submitEmpty.size"
          :notice="submitNotice"
          :busy="busy"
          @digit="game.applyDigit"
          @erase="game.erase"
          @undo="game.undoMove"
          @toggle-notes="game.toggleNoteMode"
          @submit="handleSubmit"
          @abandon="requestAbandon"
          @retry="retryAfterFail"
          @play-again="playAgain"
          @back-to-lobby="backToLobby"
        />
      </div>
    </div>

    <!-- Unified Tabbed Reference Sheet (Hall of Fame / Stats / History & Sync) -->
    <div
      v-if="activePanel"
      class="sudoku-overlay"
      @click.self="closePanel"
    >
      <div
        class="sudoku-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="数独记录与名人堂"
      >
        <header class="sudoku-sheet__head">
          <div class="sudoku-sheet__tabs" role="tablist">
            <button
              v-for="tab in PANEL_TABS"
              :key="tab.id"
              type="button"
              role="tab"
              class="sudoku-sheet__tab"
              :class="{ 'is-active': activePanel === tab.id }"
              :aria-selected="activePanel === tab.id"
              @click="activePanel = tab.id"
            >
              {{ tab.label }}
            </button>
          </div>
          <button type="button" class="sudoku-sheet__close" aria-label="关闭面板" @click="closePanel">
            ×
          </button>
        </header>

        <div class="sudoku-sheet__body">
          <SudokuHallOfFame v-if="activePanel === 'hof'" :global-best-ms="globalBestMs" />
          <SudokuStats
            v-else-if="activePanel === 'stats'"
            :total-completed="totalCompleted"
            :global-best-ms="globalBestMs"
            :average-ms="averageMs"
            :by-difficulty="byDifficulty"
            :best-by-difficulty="bestByDifficulty"
            :bank-counts="bankCounts"
          />
          <SudokuHistory
            v-else-if="activePanel === 'history'"
            :entries="completionHistory"
            :storage-mode="storageMode"
            :linked-file-name="linkedFileName"
            :storage-message="storageMessage"
            :supports-file-sync="supportsFileSync()"
            @bind-file="bindSyncFile"
            @bind-new="bindNewSyncFile"
            @unbind="unbindSyncFile"
            @export-data="exportData"
            @import-data="importData"
          />
        </div>
      </div>
    </div>

    <!-- Abandon confirmation dialog -->
    <div
      v-if="showAbandonConfirm"
      class="sudoku-overlay"
      @click.self="cancelAbandon"
    >
      <div
        class="sudoku-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="sudoku-abandon-title"
      >
        <p class="sudoku-eyebrow">确认操作</p>
        <h3 id="sudoku-abandon-title" class="sudoku-dialog__title">放弃当前对局？</h3>
        <p class="sudoku-dialog__copy">
          返回大厅后，本局进度与用时都会清零，不会写入历史记录或最佳成绩。
        </p>
        <div class="sudoku-dialog__actions">
          <button type="button" class="sudoku-btn sudoku-btn--primary" @click="confirmAbandon">
            确认放弃
          </button>
          <button type="button" class="sudoku-btn sudoku-btn--ghost" @click="cancelAbandon">
            继续做题
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
