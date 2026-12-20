<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { withBase } from "vitepress";
import "./laser-box.css";
import { CHAPTERS } from "./chapters";
import { generateRandomPuzzleAsync } from "./engine/laser-engine";
import { useLaserGame } from "./composables/useLaserGame";
import { computeStars, useLaserRecords } from "./composables/useLaserRecords";
import LaserBoard from "./LaserBoard.vue";
import LaserControlPanel from "./LaserControlPanel.vue";
import LaserDrawer, { type DrawerTab } from "./LaserDrawer.vue";
import type { ChamberTheme, LaserPuzzle, PuzzleBankData, VictorySummary } from "./types";

const game = useLaserGame();
const recordsApi = useLaserRecords();

const {
  puzzle,
  solutionCells,
  marks,
  evaluatedChannels,
  activeChannelId,
  hoveredPort,
  pulseChannelId,
  selectedCell,
  brush,
  showHypothesisBeams,
  blindMode,
  startedAt,
  finalElapsedMs,
  solved,
  showTrueSolution,
  counterexamplesUsed,
  notice,
  placedMirrors,
  canUndo,
  matchedChannelsCount,
  conflictChannelsCount,
  clearLineCandidateCells,
  hoverPreviewRay,
} = game;

const {
  records,
  randomHistory,
  completedCount,
  totalStars,
  threeStarCount,
  chapterStats,
} = recordsApi;

const bank = ref<LaserPuzzle[]>([]);
const loadingBank = ref<boolean>(true);
const generatingRandom = ref<boolean>(false);
const theme = ref<ChamberTheme>("paper");
const drawerOpen = ref<boolean>(false);
const drawerTab = ref<DrawerTab>("levels");
const victory = ref<VictorySummary | null>(null);

const currentChapter = computed(() =>
  puzzle.value?.chapter
    ? CHAPTERS.find((c) => c.id === puzzle.value?.chapter) ?? null
    : null
);

const hasPrevLevel = computed(
  () => puzzle.value?.number != null && puzzle.value.number > 1
);

const hasNextLevel = computed(
  () => puzzle.value?.number != null && puzzle.value.number < bank.value.length
);

function openDrawer(tab: DrawerTab) {
  drawerTab.value = tab;
  drawerOpen.value = true;
}

function selectCampaignPuzzle(target: LaserPuzzle) {
  victory.value = null;
  game.loadPuzzle(target);
  drawerOpen.value = false;
}

function goByOffset(delta: number) {
  if (!puzzle.value?.number) return;
  const nextNum = puzzle.value.number + delta;
  const found = bank.value.find((p) => p.number === nextNum);
  if (found) selectCampaignPuzzle(found);
}

function jumpToNextUnsolved() {
  const curNum = puzzle.value?.number ?? 0;
  const nextNum = recordsApi.findNextUnsolvedNumber(curNum);
  const found = bank.value.find((p) => p.number === nextNum) ?? bank.value[0];
  if (found) selectCampaignPuzzle(found);
}

async function handleGenerateRandom(payload: {
  mirrors: number;
  gridSize: number | "auto";
  seed?: string;
}) {
  if (generatingRandom.value) return;
  generatingRandom.value = true;
  try {
    const generated = await generateRandomPuzzleAsync(payload);
    victory.value = null;
    game.loadPuzzle(generated);
    drawerOpen.value = false;
  } catch (e) {
    notice.value = {
      kind: "warn",
      text: e instanceof Error ? e.message : "随机暗箱构造失败，请重试。",
    };
  } finally {
    generatingRandom.value = false;
  }
}

async function handlePlaySeed(seed: string) {
  await handleGenerateRandom({ mirrors: 8, gridSize: "auto", seed });
}

function handleSubmit() {
  if (!puzzle.value) return;
  const res = game.verifySubmission();
  if (!res.ok) return;

  const active = puzzle.value;
  const stars = computeStars(
    res.shotsUsed,
    active.parShots,
    active.gridSize,
    counterexamplesUsed.value
  );
  const { isNewBestTime, isNewBestShots } = recordsApi.recordVictory(
    active,
    res.elapsedMs,
    res.shotsUsed,
    stars
  );
  victory.value = {
    puzzle: active,
    timeMs: res.elapsedMs,
    shotsUsed: res.shotsUsed,
    stars,
    isNewBestTime,
    isNewBestShots,
    counterexamplesUsed: counterexamplesUsed.value,
  };
}

async function handleImportBackup(file: File) {
  try {
    const msg = await recordsApi.importBackup(file);
    notice.value = { kind: "info", text: msg };
  } catch (e) {
    notice.value = {
      kind: "warn",
      text: e instanceof Error ? e.message : "备份导入失败",
    };
  }
}

function onGlobalKeydown(e: KeyboardEvent) {
  if (e.key === "Escape" && drawerOpen.value) {
    drawerOpen.value = false;
  }
}

onMounted(async () => {
  recordsApi.refresh();
  window.addEventListener("keydown", onGlobalKeydown);
  try {
    const mod = (await import("../../../data/laser-box/puzzles.json")) as {
      default: PuzzleBankData;
    };
    bank.value = mod.default.puzzles;
    const startNum = recordsApi.findNextUnsolvedNumber(0);
    const initial = bank.value.find((p) => p.number === startNum) ?? bank.value[0];
    if (initial) game.loadPuzzle(initial);
  } finally {
    loadingBank.value = false;
  }
});

onUnmounted(() => {
  window.removeEventListener("keydown", onGlobalKeydown);
});
</script>

<template>
  <div class="laser-app">
    <!-- Top Editorial Masthead -->
    <header class="laser-topbar">
      <div class="laser-topbar__brand">
        <div class="laser-crumb-row">
          <a :href="withBase('/demos/')" class="laser-crumb">← Demo 总览</a>
          <span class="laser-crumb-sep" aria-hidden="true">/</span>
          <span class="laser-eyebrow">Interactive Demo · Optical Deduction</span>
        </div>
        <h1 class="laser-topbar__title site-page-title">Laser Box</h1>
        <p class="laser-topbar__lede">
          在暗箱四周发射脉冲激光，凭出口位置与飞行光程反推箱内每一面 45° 双面斜镜的坐标与朝向。
        </p>
      </div>

      <nav class="laser-topbar__nav" aria-label="题库与辅助面板">
        <button
          type="button"
          class="laser-nav-btn"
          :class="{ 'is-active': drawerOpen && drawerTab === 'levels' }"
          @click="openDrawer('levels')"
        >
          100 关题库
          <small>{{ completedCount }}/100</small>
        </button>
        <button
          type="button"
          class="laser-nav-btn"
          :class="{ 'is-active': drawerOpen && drawerTab === 'guide' }"
          @click="openDrawer('guide')"
        >
          推理指南
        </button>
        <button
          type="button"
          class="laser-nav-btn"
          :class="{ 'is-active': drawerOpen && drawerTab === 'stats' }"
          @click="openDrawer('stats')"
        >
          个人战绩
          <small v-if="totalStars > 0">★{{ totalStars }}</small>
        </button>
      </nav>
    </header>

    <!-- Campaign Level Strip & Instant Random Trigger -->
    <div v-if="puzzle" class="laser-stagebar">
      <div class="laser-stagebar__left">
        <template v-if="puzzle.number != null">
          <button
            type="button"
            class="laser-step-nav"
            :disabled="!hasPrevLevel"
            aria-label="上一关"
            @click="goByOffset(-1)"
          >
            ←
          </button>
          <button
            type="button"
            class="laser-level-pill"
            title="点击打开 100 关选关面板"
            @click="openDrawer('levels')"
          >
            <strong>第 {{ String(puzzle.number).padStart(3, "0") }} / 100 关</strong>
            <span v-if="currentChapter">
              · 第 {{ currentChapter.roman }} 章「{{ currentChapter.title }}」
            </span>
          </button>
          <button
            type="button"
            class="laser-step-nav"
            :disabled="!hasNextLevel"
            aria-label="下一关"
            @click="goByOffset(1)"
          >
            →
          </button>
        </template>
        <template v-else>
          <span class="laser-level-pill is-random">
            <strong>自由随机实验室</strong>
            <span>· {{ puzzle.gridSize }}×{{ puzzle.gridSize }} · {{ puzzle.mirrors }} 面镜</span>
          </span>
          <button
            type="button"
            class="laser-text-btn"
            @click="jumpToNextUnsolved"
          >
            返回 100 关主线
          </button>
        </template>
      </div>

      <div class="laser-stagebar__right">
        <button
          type="button"
          class="laser-quick-random"
          :disabled="generatingRandom"
          @click="handleGenerateRandom({ mirrors: puzzle.mirrors, gridSize: 'auto' })"
        >
          {{ generatingRandom ? "正在构造唯一解…" : `🎲 随机生成 (${puzzle.mirrors} 镜)` }}
        </button>
      </div>
    </div>

    <!-- Loading skeleton -->
    <div v-if="loadingBank || !puzzle" class="laser-loading" role="status">
      正在校准光学暗箱与 100 道渐进式题库…
    </div>

    <!-- 2-Column Focus Optical Workbench -->
    <div v-else class="laser-workbench">
      <LaserBoard
        :puzzle="puzzle"
        :marks="marks"
        :solution-cells="solutionCells"
        :evaluated-channels="evaluatedChannels"
        :active-channel-id="activeChannelId"
        :hovered-port="hoveredPort"
        :pulse-channel-id="pulseChannelId"
        :hover-preview-ray="hoverPreviewRay"
        :selected-cell="selectedCell"
        :placed-mirrors="placedMirrors"
        :show-hypothesis-beams="showHypothesisBeams"
        :blind-mode="blindMode"
        :solved="solved"
        :show-true-solution="showTrueSolution"
        :keyboard-paused="drawerOpen"
        :theme="theme"
        @update:theme="theme = $event"
        @cell-click="(idx, right) => game.clickCell(idx, right)"
        @set-explicit="(idx, st) => game.setCellExplicit(idx, st)"
        @erase-cell="(idx) => game.setCellExplicit(idx, 0)"
        @move="(dr, dc) => game.moveSelection(dr, dc)"
        @fire-port="game.firePort"
        @hover-port="hoveredPort = $event"
        @undo="game.undo"
        @submit="handleSubmit"
      />

      <LaserControlPanel
        :puzzle="puzzle"
        :placed-mirrors="placedMirrors"
        :evaluated-channels="evaluatedChannels"
        :active-channel-id="activeChannelId"
        :matched-channels-count="matchedChannelsCount"
        :conflict-channels-count="conflictChannelsCount"
        :clear-line-count="clearLineCandidateCells.length"
        :brush="brush"
        :show-hypothesis-beams="showHypothesisBeams"
        :blind-mode="blindMode"
        :can-undo="canUndo"
        :started-at="startedAt"
        :final-elapsed-ms="finalElapsedMs"
        :solved="solved"
        :notice="notice"
        :victory="victory"
        :generating-random="generatingRandom"
        :has-next-level="hasNextLevel"
        @update:brush="brush = $event"
        @update:show-hypothesis-beams="showHypothesisBeams = $event"
        @update:blind-mode="blindMode = $event"
        @select-channel="game.selectChannel"
        @hover-port="hoveredPort = $event"
        @auto-fill-clear="game.autoFillClearLines"
        @undo="game.undo"
        @reset-board="game.resetDeductions"
        @submit="handleSubmit"
        @next-level="goByOffset(1)"
        @open-levels="openDrawer('levels')"
        @generate-random="handleGenerateRandom"
      />
    </div>

    <!-- Bottom Reader-Friendly Quick Primer Strip -->
    <section class="laser-primer" aria-labelledby="laser-primer-title">
      <div class="laser-primer__head">
        <h2 id="laser-primer-title" class="laser-section-title">三步破译法则 · 纯粹几何光学扣除</h2>
        <button type="button" class="laser-text-btn" @click="openDrawer('guide')">
          查看完整四条光学定理 →
        </button>
      </div>
      <div class="laser-primer__grid">
        <article>
          <span class="laser-primer__step">01 · 外围测光</span>
          <p>
            点击四周端口发射激光，记录<strong>出口配对</strong>与<strong>飞行光程</strong>（穿过的格数）。光路双向可逆，一枪即可锁定一对出入口。
          </p>
        </article>
        <article>
          <span class="laser-primer__step">02 · 贯通排空</span>
          <p>
            正对射出且光程等于边长（<code>L = N</code>）意味着零反射直线穿过，可点击「贯通排空 ×」一键排除整行或整列，迅速压缩搜索空间。
          </p>
        </article>
        <article>
          <span class="laser-primer__step">03 · 实时验光</span>
          <p>
            在网格内摆设 <code>/</code> 或 <code>\</code> 斜镜，盒内会实时绘制假想折线光束；当虚线转化为实心激光且端口亮起 <code>✓</code>，即代表该通道推演吻合。
          </p>
        </article>
      </div>
    </section>

    <!-- Tabbed Drawer (100 Levels / Optical Guide / Records & Seeds) -->
    <LaserDrawer
      v-if="drawerOpen"
      :active-tab="drawerTab"
      :puzzles="bank"
      :current-puzzle-id="puzzle?.id ?? ''"
      :records="records"
      :random-history="randomHistory"
      :completed-count="completedCount"
      :total-stars="totalStars"
      :three-star-count="threeStarCount"
      :chapter-stats="chapterStats"
      @update:active-tab="drawerTab = $event"
      @close="drawerOpen = false"
      @select-puzzle="selectCampaignPuzzle"
      @jump-next-unsolved="jumpToNextUnsolved"
      @play-seed="handlePlaySeed"
      @export-backup="recordsApi.exportBackup"
      @import-backup="handleImportBackup"
    />
  </div>
</template>
