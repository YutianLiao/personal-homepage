<script setup lang="ts">
import { computed, ref } from "vue";
import { CHAPTERS } from "./chapters";
import type {
  ChapterId,
  LaserPuzzle,
  LevelRecord,
  RandomSolveEntry,
} from "./types";

export type DrawerTab = "levels" | "guide" | "stats";

const props = defineProps<{
  activeTab: DrawerTab;
  puzzles: LaserPuzzle[];
  currentPuzzleId: string;
  records: Readonly<Record<string, LevelRecord>>;
  randomHistory: readonly RandomSolveEntry[];
  completedCount: number;
  totalStars: number;
  threeStarCount: number;
  chapterStats: Array<{
    chapterId: ChapterId;
    solved: number;
    total: number;
    stars: number;
    maxStars: number;
  }>;
}>();

const emit = defineEmits<{
  "update:activeTab": [tab: DrawerTab];
  close: [];
  selectPuzzle: [puzzle: LaserPuzzle];
  jumpNextUnsolved: [];
  playSeed: [seed: string];
  exportBackup: [];
  importBackup: [file: File];
}>();

const selectedChapter = ref<ChapterId | "all">("all");
const seedInput = ref("");
const backupMsg = ref("");

const TABS: Array<{ id: DrawerTab; label: string }> = [
  { id: "levels", label: "100 关题库" },
  { id: "guide", label: "光学推理指南" },
  { id: "stats", label: "战绩与种子" },
];

const filteredPuzzles = computed(() => {
  if (selectedChapter.value === "all") return props.puzzles;
  return props.puzzles.filter((p) => p.chapter === selectedChapter.value);
});

const activeChapterInfo = computed(() =>
  selectedChapter.value === "all"
    ? null
    : CHAPTERS.find((c) => c.id === selectedChapter.value) ?? null
);

function formatShortTime(ms: number): string {
  const s = Math.round(ms / 100) / 10;
  if (s < 60) return `${s.toFixed(1)}s`;
  const m = Math.floor(s / 60);
  const rem = Math.round(s % 60);
  return `${m}m${String(rem).padStart(2, "0")}s`;
}

function submitSeed() {
  const clean = seedInput.value.trim();
  if (!clean) return;
  emit("playSeed", clean);
  seedInput.value = "";
}

function onFileChange(e: Event) {
  const input = e.target as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  emit("importBackup", file);
  backupMsg.value = "已提交合并本地记录";
  input.value = "";
}
</script>

<template>
  <div class="laser-overlay" @click.self="emit('close')">
    <div
      class="laser-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="Laser Box 题库与光学推理指南"
    >
      <header class="laser-sheet__head">
        <div class="laser-sheet__tabs" role="tablist">
          <button
            v-for="tab in TABS"
            :key="tab.id"
            type="button"
            role="tab"
            class="laser-sheet__tab"
            :class="{ 'is-active': activeTab === tab.id }"
            :aria-selected="activeTab === tab.id"
            @click="emit('update:activeTab', tab.id)"
          >
            {{ tab.label }}
          </button>
        </div>
        <button
          type="button"
          class="laser-sheet__close"
          aria-label="关闭抽屉"
          @click="emit('close')"
        >
          ×
        </button>
      </header>

      <div class="laser-sheet__body">
        <!-- TAB 1: 100 Progressive Curated Levels -->
        <div v-if="activeTab === 'levels'" class="laser-levels">
          <div class="laser-levels__summary">
            <div>
              <span class="laser-label">闯关总进度</span>
              <p class="laser-levels__headline">
                已破译 <strong>{{ completedCount }}</strong> / 100 关 · 累计
                <strong>★ {{ totalStars }}</strong> / 300
              </p>
            </div>
            <button
              v-if="completedCount < 100"
              type="button"
              class="laser-btn laser-btn--primary laser-btn--sm"
              @click="emit('jumpNextUnsolved')"
            >
              前往下一未通关 →
            </button>
          </div>

          <div class="laser-chapter-pills" role="group" aria-label="按章节筛选关卡">
            <button
              type="button"
              class="laser-chapter-pill"
              :class="{ 'is-active': selectedChapter === 'all' }"
              @click="selectedChapter = 'all'"
            >
              全部 (100)
            </button>
            <button
              v-for="ch in CHAPTERS"
              :key="ch.id"
              type="button"
              class="laser-chapter-pill"
              :class="{ 'is-active': selectedChapter === ch.id }"
              @click="selectedChapter = ch.id"
            >
              {{ ch.roman }} · {{ ch.title }}
              <small>
                {{ chapterStats.find((s) => s.chapterId === ch.id)?.solved ?? 0 }}/20
              </small>
            </button>
          </div>

          <p v-if="activeChapterInfo" class="laser-chapter-desc">
            <strong>第 {{ activeChapterInfo.roman }} 章（{{ activeChapterInfo.rangeLabel }} · {{ activeChapterInfo.gridLabel }} · {{ activeChapterInfo.mirrorRange }}）</strong>：{{ activeChapterInfo.summary }}
          </p>

          <div class="laser-levels__grid">
            <button
              v-for="item in filteredPuzzles"
              :key="item.id"
              type="button"
              class="laser-level-tile"
              :class="{
                'is-current': item.id === currentPuzzleId,
                'is-solved': Boolean(records[item.id]),
              }"
              @click="emit('selectPuzzle', item)"
            >
              <div class="laser-level-tile__top">
                <span class="laser-level-tile__num">
                  #{{ String(item.number ?? 0).padStart(3, "0") }}
                </span>
                <span v-if="records[item.id]" class="laser-level-tile__stars">
                  {{ "★".repeat(records[item.id].stars) }}
                </span>
              </div>
              <span class="laser-level-tile__spec">
                {{ item.gridSize }}×{{ item.gridSize }} · {{ item.mirrors }} 镜
              </span>
              <span class="laser-level-tile__best">
                <template v-if="records[item.id]">
                  {{ records[item.id].bestShots }} 枪 · {{ formatShortTime(records[item.id].bestTimeMs) }}
                </template>
                <template v-else>Par {{ item.parShots }} 枪</template>
              </span>
            </button>
          </div>
        </div>

        <!-- TAB 2: Illustrated Optical Deduction Guide -->
        <div v-else-if="activeTab === 'guide'" class="laser-guide-sheet">
          <p class="laser-guide-sheet__intro">
            暗箱内藏有固定数量的 <strong>45° 双面反射斜镜</strong>（<code>/</code> 或 <code>\</code>）。每束入射激光遇到斜镜会严格偏折
            90°，且光路满足<strong>时间反演对称性</strong>（从 A 射入由 B 射出，则从 B 射入必由 A 射出）。掌握以下四条核心扣除定律即可零猜测破案：
          </p>

          <div class="laser-theorems">
            <article class="laser-theorem">
              <span class="laser-theorem__idx">定律 01</span>
              <h3>正对贯通排空（L = N）</h3>
              <p>
                在 N×N 棋盘上，若顶底同列（如 <code>N3 ↔ S3</code>）或左右同行（如 <code>W2 ↔ E2</code>）正对穿出，且<strong>飞行光程恰好等于 N</strong>，由于曼哈顿最短路径唯一，光线绝无任何偏折——整行或整列可一次性全部标为必空 <code>×</code>。
              </p>
            </article>

            <article class="laser-theorem">
              <span class="laser-theorem__idx">定律 02</span>
              <h3>相邻边角定镜（短光程锁定）</h3>
              <p>
                若相邻两条边的端口配对且光程极短，可直接反推交点镜面。例如左上角 <code>N1 ↔ W1</code> 且光程为 <code>1 格</code>，光线刚进入 <code>(R1, C1)</code> 即向左折射射出，故 <code>(R1, C1)</code> 必为 <code>/</code> 镜。
              </p>
            </article>

            <article class="laser-theorem">
              <span class="laser-theorem__idx">定律 03</span>
              <h3>迂回弯道识别（正对但 L &gt; N）</h3>
              <p>
                若 <code>N3 ↔ S3</code> 虽从正对端口穿出，但光程读数为 <code>N + 4</code>（如 6×6 读出 10 格），说明光线在中途经历了「侧向偏折 2 格 → 平行南下 → 再次折返归列」的<strong>四镜迂回弯道</strong>。
              </p>
            </article>

            <article class="laser-theorem">
              <span class="laser-theorem__idx">定律 04</span>
              <h3>盒内推演光路与剩余镜数锁死</h3>
              <p>
                每放置一块推演镜，盒内都会实时绘制假想光束。当两条交叉光束穿过同一格时，镜面朝向（<code>/</code> 或 <code>\</code>）会同时决定两条光束的去向；配合<strong>总镜子数上限</strong>，即可排除所有伪分支。
              </p>
            </article>
          </div>
        </div>

        <!-- TAB 3: Personal Records, Seed Replay & Backup -->
        <div v-else class="laser-stats-sheet">
          <dl class="laser-stats-cards">
            <div>
              <dt>100 关破译进度</dt>
              <dd>{{ completedCount }} <small>/ 100</small></dd>
            </div>
            <div>
              <dt>累计星级</dt>
              <dd>★ {{ totalStars }} <small>/ 300</small></dd>
            </div>
            <div>
              <dt>★★★ 极简探测关数</dt>
              <dd>{{ threeStarCount }}</dd>
            </div>
            <div>
              <dt>随机暗箱破译局数</dt>
              <dd>{{ randomHistory.length }}</dd>
            </div>
          </dl>

          <section class="laser-stats-block">
            <h3>输入种子码复现随机题</h3>
            <form class="laser-seed-form" @submit.prevent="submitSeed">
              <input
                v-model="seedInput"
                type="text"
                class="laser-seed-input"
                placeholder="例如：8X8-M12-7K3P"
                aria-label="随机题目种子码"
              />
              <button
                type="submit"
                class="laser-btn laser-btn--primary laser-btn--sm"
                :disabled="!seedInput.trim()"
              >
                载入种子
              </button>
            </form>
          </section>

          <section class="laser-stats-block">
            <h3>各章节完成度</h3>
            <ul class="laser-chapter-bars" role="list">
              <li v-for="ch in CHAPTERS" :key="ch.id">
                <span class="laser-chapter-bars__name">
                  第 {{ ch.roman }} 章 · {{ ch.title }}
                </span>
                <span class="laser-chapter-bars__track">
                  <span
                    class="laser-chapter-bars__fill"
                    :style="{
                      width: `${((chapterStats.find((s) => s.chapterId === ch.id)?.solved ?? 0) / 20) * 100}%`,
                    }"
                  />
                </span>
                <span class="laser-chapter-bars__val">
                  {{ chapterStats.find((s) => s.chapterId === ch.id)?.solved ?? 0 }}/20 · ★{{
                    chapterStats.find((s) => s.chapterId === ch.id)?.stars ?? 0
                  }}
                </span>
              </li>
            </ul>
          </section>

          <section v-if="randomHistory.length" class="laser-stats-block">
            <h3>近期随机暗箱记录</h3>
            <ul class="laser-random-log" role="list">
              <li v-for="entry in randomHistory.slice(0, 8)" :key="entry.id">
                <span>
                  <code>{{ entry.seed }}</code> · {{ entry.gridSize }}×{{ entry.gridSize }} · {{ entry.mirrors }} 镜
                </span>
                <span>
                  {{ "★".repeat(entry.stars) }} · {{ entry.shots }} 枪 · {{ formatShortTime(entry.timeMs) }}
                </span>
                <button
                  type="button"
                  class="laser-text-btn"
                  @click="emit('playSeed', entry.seed)"
                >
                  重玩
                </button>
              </li>
            </ul>
          </section>

          <section class="laser-stats-block laser-stats-block--backup">
            <div>
              <h3>本地进度备份</h3>
              <p>所有通关星级与随机历史均保存在浏览器本地，可导出 JSON 备份或跨设备合并。</p>
              <p v-if="backupMsg" class="laser-backup-msg">{{ backupMsg }}</p>
            </div>
            <div class="laser-backup-btns">
              <button type="button" class="laser-btn laser-btn--sm" @click="emit('exportBackup')">
                导出 JSON
              </button>
              <label class="laser-btn laser-btn--sm laser-btn--ghost laser-upload-lbl">
                导入合并
                <input type="file" accept="application/json,.json" hidden @change="onFileChange" />
              </label>
            </div>
          </section>
        </div>
      </div>
    </div>
  </div>
</template>
