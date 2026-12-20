<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  autoGridSizeForMirrors,
  CHANNEL_COLORS,
  GLOBAL_MAX_MIRRORS,
  GRID_MAX_MIRRORS,
} from "./chapters";
import { portInfo } from "./engine/laser-engine";
import LaserTimer from "./LaserTimer.vue";
import type { BoardNotice } from "./composables/useLaserGame";
import type {
  EvaluatedChannel,
  LaserPuzzle,
  ToolBrush,
  VictorySummary,
} from "./types";

const props = defineProps<{
  puzzle: LaserPuzzle;
  placedMirrors: number;
  evaluatedChannels: EvaluatedChannel[];
  activeChannelId: number | null;
  matchedChannelsCount: number;
  conflictChannelsCount: number;
  clearLineCount: number;
  brush: ToolBrush;
  showHypothesisBeams: boolean;
  blindMode: boolean;
  canUndo: boolean;
  startedAt: number;
  finalElapsedMs: number | null;
  solved: boolean;
  notice: BoardNotice | null;
  victory: VictorySummary | null;
  generatingRandom: boolean;
  hasNextLevel: boolean;
}>();

const emit = defineEmits<{
  "update:brush": [brush: ToolBrush];
  "update:showHypothesisBeams": [on: boolean];
  "update:blindMode": [on: boolean];
  selectChannel: [channelId: number | null];
  hoverPort: [port: number | null];
  autoFillClear: [];
  undo: [];
  resetBoard: [];
  submit: [];
  nextLevel: [];
  openLevels: [];
  generateRandom: [payload: { mirrors: number; gridSize: number | "auto"; seed?: string }];
}>();

const randomMirrors = ref<number>(6);
const randomGridMode = ref<number | "auto">("auto");
const customSeed = ref<string>("");
const showRandomCard = ref<boolean>(false);

const effectiveMaxMirrors = computed(() => {
  if (randomGridMode.value === "auto") return GLOBAL_MAX_MIRRORS;
  return GRID_MAX_MIRRORS[randomGridMode.value] ?? GLOBAL_MAX_MIRRORS;
});

watch(effectiveMaxMirrors, (cap) => {
  if (randomMirrors.value > cap) randomMirrors.value = cap;
});

const effectivePreviewGrid = computed(() =>
  randomGridMode.value === "auto"
    ? autoGridSizeForMirrors(randomMirrors.value)
    : randomGridMode.value
);

const mirrorDiff = computed(() => props.puzzle.mirrors - props.placedMirrors);

const mirrorPct = computed(() =>
  props.puzzle.mirrors > 0
    ? Math.min(100, Math.round((props.placedMirrors / props.puzzle.mirrors) * 100))
    : 0
);

const shotsUsed = computed(() => props.evaluatedChannels.length);

const currentStarPreview = computed<1 | 2 | 3>(() => {
  if (shotsUsed.value <= props.puzzle.parShots) return 3;
  if (shotsUsed.value <= Math.min(2 * props.puzzle.gridSize, props.puzzle.parShots + 3)) return 2;
  return 1;
});

const BRUSHES: Array<{ id: ToolBrush; symbol: string; label: string }> = [
  { id: "cycle", symbol: "↻", label: "循环" },
  { id: "slash", symbol: "/", label: "斜镜" },
  { id: "backslash", symbol: "\\", label: "反斜镜" },
  { id: "empty", symbol: "×", label: "标空" },
];

function formatDuration(ms: number): string {
  const sec = (ms / 1000).toFixed(1);
  if (ms < 60000) return `${sec}s`;
  const m = Math.floor(ms / 60000);
  const rem = ((ms % 60000) / 1000).toFixed(1).padStart(4, "0");
  return `${m}m ${rem}s`;
}

function channelColor(idx: number): string {
  return CHANNEL_COLORS[idx % CHANNEL_COLORS.length];
}

function triggerRandom(useRandomCount = false) {
  if (useRandomCount) {
    const cap = effectiveMaxMirrors.value;
    randomMirrors.value = 2 + Math.floor(Math.random() * (cap - 1));
  }
  const seed = customSeed.value.trim() || undefined;
  emit("generateRandom", {
    mirrors: randomMirrors.value,
    gridSize: randomGridMode.value,
    seed,
  });
  if (seed) customSeed.value = "";
}
</script>

<template>
  <aside class="laser-panel" aria-label="暗箱观测与控制面板">
    <!-- 1. Telemetry & Progress Card -->
    <section class="laser-card laser-card--telemetry">
      <div class="laser-telemetry__top">
        <div>
          <span class="laser-label">实验计时</span>
          <div class="laser-telemetry__time">
            <LaserTimer
              :started-at="startedAt"
              :running="!solved"
              :final-ms="finalElapsedMs"
            />
          </div>
        </div>
        <div class="laser-telemetry__shots">
          <span class="laser-label">激光探测 / 基准 Par</span>
          <div class="laser-shots-readout">
            <strong>{{ shotsUsed }}</strong>
            <span>/ {{ puzzle.parShots }} 枪</span>
            <em class="laser-stars-preview" :title="`当前探测数对应 ${currentStarPreview} 星评级`">
              {{ "★".repeat(currentStarPreview) }}{{ "☆".repeat(3 - currentStarPreview) }}
            </em>
          </div>
        </div>
      </div>

      <div class="laser-progress">
        <div class="laser-progress__meta">
          <span>
            镜面部署 <strong>{{ placedMirrors }}</strong> / {{ puzzle.mirrors }}
          </span>
          <span :class="{ 'is-over': mirrorDiff < 0, 'is-ready': mirrorDiff === 0 }">
            <template v-if="mirrorDiff > 0">还需放置 {{ mirrorDiff }} 面</template>
            <template v-else-if="mirrorDiff === 0">数量已齐 ✓</template>
            <template v-else>多放了 {{ Math.abs(mirrorDiff) }} 面</template>
          </span>
        </div>
        <div class="laser-progress__bar" role="progressbar" :aria-valuenow="placedMirrors" :aria-valuemin="0" :aria-valuemax="puzzle.mirrors">
          <span
            class="laser-progress__fill"
            :class="{ 'is-over': mirrorDiff < 0, 'is-ready': mirrorDiff === 0 }"
            :style="{ width: `${mirrorPct}%` }"
          />
        </div>
      </div>

      <!-- Inline Victory Banner (does not obstruct the revealed optical chamber!) -->
      <div v-if="solved && victory" class="laser-victory" role="status">
        <div class="laser-victory__head">
          <span class="laser-victory__stars">
            {{ "★".repeat(victory.stars) }}{{ "☆".repeat(3 - victory.stars) }}
          </span>
          <strong>光学暗箱破译完成！</strong>
        </div>
        <p class="laser-victory__stats">
          用时 <strong>{{ formatDuration(victory.timeMs) }}</strong> · 探测
          <strong>{{ victory.shotsUsed }}</strong> 枪（Par {{ puzzle.parShots }}）
          <span v-if="victory.isNewBestShots" class="laser-pill-tag">最少探测纪录</span>
        </p>
        <div class="laser-victory__actions">
          <button
            v-if="puzzle.number != null && hasNextLevel"
            type="button"
            class="laser-btn laser-btn--primary"
            @click="emit('nextLevel')"
          >
            下一关 (#{{ String((puzzle.number ?? 0) + 1).padStart(3, "0") }}) →
          </button>
          <button
            type="button"
            class="laser-btn"
            :class="{ 'laser-btn--primary': puzzle.number == null || !hasNextLevel }"
            :disabled="generatingRandom"
            @click="triggerRandom(false)"
          >
            {{ generatingRandom ? "构造中…" : "再来一局随机题" }}
          </button>
          <button type="button" class="laser-btn laser-btn--ghost" @click="emit('openLevels')">
            选关列表
          </button>
        </div>
      </div>

      <!-- Contextual Notice -->
      <p
        v-else-if="notice"
        class="laser-notice"
        :class="`is-${notice.kind}`"
        role="status"
      >
        {{ notice.text }}
      </p>
    </section>

    <!-- 2. Deduction Brush & Submit Workbench -->
    <section class="laser-card">
      <div class="laser-card__row">
        <span class="laser-label">落子画笔</span>
        <div class="laser-toggles">
          <button
            type="button"
            class="laser-chip-toggle"
            :class="{ 'is-on': showHypothesisBeams }"
            :aria-pressed="showHypothesisBeams"
            title="在棋盘内部根据你放置的镜子实时渲染推演光路"
            @click="emit('update:showHypothesisBeams', !showHypothesisBeams)"
          >
            推演光路 {{ showHypothesisBeams ? "开" : "关" }}
          </button>
          <button
            type="button"
            class="laser-chip-toggle"
            :class="{ 'is-on': blindMode }"
            :aria-pressed="blindMode"
            title="硬核盲测模式：隐藏出口的光程格数读数，仅凭出口位置推理"
            @click="emit('update:blindMode', !blindMode)"
          >
            {{ blindMode ? "硬核盲测" : "ToF 光程" }}
          </button>
        </div>
      </div>

      <div class="laser-brushes" role="radiogroup" aria-label="落子画笔模式">
        <button
          v-for="b in BRUSHES"
          :key="b.id"
          type="button"
          role="radio"
          class="laser-brush"
          :class="{ 'is-active': brush === b.id }"
          :aria-checked="brush === b.id"
          :disabled="solved"
          @click="emit('update:brush', b.id)"
        >
          <span class="laser-brush__sym">{{ b.symbol }}</span>
          <span class="laser-brush__lbl">{{ b.label }}</span>
        </button>
      </div>

      <div class="laser-actions-row">
        <button
          type="button"
          class="laser-btn laser-btn--sm"
          :disabled="solved || clearLineCount === 0"
          :title="clearLineCount > 0 ? `自动将正对贯通线上的 ${clearLineCount} 个未标格设为 ×` : '当探测到正对穿出且 L = N 的贯通线时可用'"
          @click="emit('autoFillClear')"
        >
          贯通排空 ×<span v-if="clearLineCount > 0">({{ clearLineCount }})</span>
        </button>
        <button
          type="button"
          class="laser-btn laser-btn--sm"
          :disabled="!canUndo"
          @click="emit('undo')"
        >
          撤销
        </button>
        <button
          type="button"
          class="laser-btn laser-btn--sm laser-btn--ghost"
          :disabled="solved || (placedMirrors === 0 && evaluatedChannels.length === 0)"
          @click="emit('resetBoard')"
        >
          清空推演
        </button>
      </div>

      <button
        v-if="!solved"
        type="button"
        class="laser-btn laser-btn--primary laser-btn--block laser-submit-btn"
        :class="{ 'is-soft': mirrorDiff !== 0 }"
        @click="emit('submit')"
      >
        <template v-if="mirrorDiff === 0">揭盖验光 · 提交答案</template>
        <template v-else-if="mirrorDiff > 0">揭盖验光 · 还差 {{ mirrorDiff }} 面镜</template>
        <template v-else>揭盖验光 · 超出 {{ Math.abs(mirrorDiff) }} 面镜</template>
      </button>
    </section>

    <!-- 3. Random Unique Puzzle Generator Card -->
    <section class="laser-card laser-card--generator">
      <button
        type="button"
        class="laser-gen-toggle"
        :aria-expanded="showRandomCard || puzzle.number == null"
        @click="showRandomCard = !showRandomCard"
      >
        <div>
          <span class="laser-label">随机唯一解生成器</span>
          <strong class="laser-gen-toggle__title">
            自定义 1–{{ GLOBAL_MAX_MIRRORS }} 面镜子实时构造
          </strong>
        </div>
        <span class="laser-gen-toggle__chev" aria-hidden="true">
          {{ showRandomCard || puzzle.number == null ? "−" : "+" }}
        </span>
      </button>

      <div v-if="showRandomCard || puzzle.number == null" class="laser-gen-body">
        <div class="laser-gen-field">
          <div class="laser-gen-field__head">
            <label for="laser-mirror-slider">目标镜子数</label>
            <span class="laser-gen-readout">
              <strong>{{ randomMirrors }}</strong> 面 · {{ effectivePreviewGrid }}×{{ effectivePreviewGrid }} 网格
            </span>
          </div>
          <div class="laser-gen-slider-row">
            <button
              type="button"
              class="laser-step-btn"
              aria-label="减少一面镜子"
              :disabled="randomMirrors <= 1"
              @click="randomMirrors = Math.max(1, randomMirrors - 1)"
            >−</button>
            <input
              id="laser-mirror-slider"
              v-model.number="randomMirrors"
              type="range"
              min="1"
              :max="effectiveMaxMirrors"
              class="laser-slider"
            />
            <button
              type="button"
              class="laser-step-btn"
              aria-label="增加一面镜子"
              :disabled="randomMirrors >= effectiveMaxMirrors"
              @click="randomMirrors = Math.min(effectiveMaxMirrors, randomMirrors + 1)"
            >+</button>
          </div>
        </div>

        <div class="laser-gen-field">
          <span class="laser-gen-sublabel">棋盘尺寸（上限受 25% 光学临界密度保护）</span>
          <div class="laser-size-pills" role="group" aria-label="选择随机棋盘尺寸">
            <button
              type="button"
              :class="{ 'is-active': randomGridMode === 'auto' }"
              @click="randomGridMode = 'auto'"
            >自动匹配</button>
            <button
              v-for="sz in [5, 6, 7, 8]"
              :key="sz"
              type="button"
              :class="{ 'is-active': randomGridMode === sz }"
              @click="randomGridMode = sz"
            >{{ sz }}×{{ sz }}</button>
          </div>
        </div>

        <div class="laser-gen-actions">
          <button
            type="button"
            class="laser-btn laser-btn--primary"
            :disabled="generatingRandom"
            @click="triggerRandom(false)"
          >
            {{ generatingRandom ? "唯一解验算中…" : `生成 ${randomMirrors} 镜随机题` }}
          </button>
          <button
            type="button"
            class="laser-btn laser-btn--ghost"
            :disabled="generatingRandom"
            title="在有效范围内随机抽取镜子数量并生成题目"
            @click="triggerRandom(true)"
          >
            随机镜数盲盒
          </button>
        </div>
      </div>
    </section>

    <!-- 4. Probed Optical Channels Log -->
    <section class="laser-card laser-card--channels">
      <div class="laser-card__row">
        <span class="laser-label">
          已测光路通道 ({{ matchedChannelsCount }} / {{ evaluatedChannels.length }} 吻合)
        </span>
        <button
          v-if="activeChannelId !== null"
          type="button"
          class="laser-text-btn"
          @click="emit('selectChannel', null)"
        >
          取消聚光
        </button>
      </div>

      <p v-if="evaluatedChannels.length === 0" class="laser-channels-empty">
        点击左侧暗箱四周任意端口（如 <code>N1</code>、<code>W3</code>）发射第一束探测激光。
      </p>

      <ul v-else class="laser-channel-list" role="list">
        <li v-for="ch in evaluatedChannels" :key="ch.channelId">
          <button
            type="button"
            class="laser-channel-item"
            :class="[
              `is-${ch.status}`,
              { 'is-active': activeChannelId === ch.channelId },
            ]"
            :style="{ '--ch-color': channelColor(ch.colorIndex) }"
            @mouseenter="emit('hoverPort', ch.entryPort)"
            @mouseleave="emit('hoverPort', null)"
            @click="emit('selectChannel', ch.channelId)"
          >
            <span class="laser-channel-item__tag">{{ ch.label }}</span>
            <span class="laser-channel-item__pair">
              {{ portInfo(puzzle.gridSize, ch.entryPort).label }}
              <small>↔</small>
              {{ portInfo(puzzle.gridSize, ch.exitPort).label }}
            </span>
            <span v-if="!blindMode" class="laser-channel-item__len">
              {{ ch.trueLength }} 格
            </span>
            <span class="laser-channel-item__state">
              <template v-if="ch.status === 'matched'">✓</template>
              <template v-else-if="ch.status === 'conflict'">冲突</template>
              <template v-else>
                → {{ portInfo(puzzle.gridSize, ch.simRay.exitPort).label }}
              </template>
            </span>
          </button>
        </li>
      </ul>
    </section>
  </aside>
</template>
