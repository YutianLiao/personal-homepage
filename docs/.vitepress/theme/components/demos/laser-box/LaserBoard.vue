<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { CHANNEL_COLORS, CHAPTERS } from "./chapters";
import { portInfo } from "./engine/laser-engine";
import type {
  ChamberTheme,
  EvaluatedChannel,
  LaserPuzzle,
  MarkState,
  RayVertex,
  TracedRay,
} from "./types";

const props = defineProps<{
  puzzle: LaserPuzzle;
  marks: MarkState[];
  solutionCells: Uint8Array;
  evaluatedChannels: EvaluatedChannel[];
  activeChannelId: number | null;
  hoveredPort: number | null;
  pulseChannelId: number | null;
  hoverPreviewRay: TracedRay | null;
  selectedCell: number;
  placedMirrors: number;
  showHypothesisBeams: boolean;
  blindMode: boolean;
  solved: boolean;
  showTrueSolution: boolean;
  keyboardPaused: boolean;
  theme: ChamberTheme;
}>();

const emit = defineEmits<{
  cellClick: [index: number, rightClick: boolean];
  setExplicit: [index: number, state: MarkState];
  eraseCell: [index: number];
  move: [dr: number, dc: number];
  firePort: [port: number];
  hoverPort: [port: number | null];
  undo: [];
  submit: [];
  "update:theme": [theme: ChamberTheme];
}>();

const hoveredCell = ref<number>(-1);
const copiedSeed = ref(false);

const N = computed(() => props.puzzle.gridSize);

const chapterMeta = computed(() =>
  props.puzzle.chapter ? CHAPTERS.find((c) => c.id === props.puzzle.chapter) : null
);

const selectedCoord = computed(() => {
  const idx = hoveredCell.value >= 0 ? hoveredCell.value : props.selectedCell;
  const r = Math.floor(idx / N.value) + 1;
  const c = (idx % N.value) + 1;
  return `R${r} · C${c}`;
});

const northPorts = computed(() => Array.from({ length: N.value }, (_, c) => c));
const eastPorts = computed(() => Array.from({ length: N.value }, (_, r) => N.value + r));
const southPorts = computed(() => Array.from({ length: N.value }, (_, c) => 2 * N.value + c));
const westPorts = computed(() => Array.from({ length: N.value }, (_, r) => 3 * N.value + r));

const portLookup = computed(() => {
  const map = new Map<number, EvaluatedChannel>();
  for (const ch of props.evaluatedChannels) {
    map.set(ch.entryPort, ch);
    map.set(ch.exitPort, ch);
  }
  return map;
});

const focusedChannelId = computed<number | null>(() => {
  if (props.hoveredPort !== null) {
    const ch = portLookup.value.get(props.hoveredPort);
    if (ch) return ch.channelId;
  }
  return props.activeChannelId;
});

const ghostTargetPort = computed<number | null>(() => {
  if (focusedChannelId.value === null) return null;
  const ch = props.evaluatedChannels.find((c) => c.channelId === focusedChannelId.value);
  if (!ch || ch.portMatched) return null;
  return ch.exitPort;
});

function channelColor(colorIndex: number): string {
  return CHANNEL_COLORS[colorIndex % CHANNEL_COLORS.length];
}

function verticesToPoints(vertices: RayVertex[]): string {
  return vertices.map((v) => `${(v.x * 100).toFixed(1)},${(v.y * 100).toFixed(1)}`).join(" ");
}

const visibleRays = computed(() => {
  if (!props.showHypothesisBeams && !props.solved) return [];
  const focusId = focusedChannelId.value;
  return props.evaluatedChannels.map((ch) => {
    const isFocused = focusId === ch.channelId;
    const isDimmed = focusId !== null && !isFocused;
    return {
      ...ch,
      pointsAttr: verticesToPoints(ch.simRay.vertices),
      color: channelColor(ch.colorIndex),
      isFocused,
      isDimmed,
      isPulsing: props.pulseChannelId === ch.channelId,
    };
  });
});

/** Render mirrors in crisp SVG coordinates so beam vertices hit mirror centers with 0px drift */
const displayedMirrors = computed(() => {
  const size = N.value;
  const out: Array<{ index: number; row: number; col: number; kind: 1 | 2; x1: number; y1: number; x2: number; y2: number }> = [];
  for (let i = 0; i < size * size; i++) {
    const raw = props.showTrueSolution ? props.solutionCells[i] : props.marks[i];
    if (raw !== 1 && raw !== 2) continue;
    const row = Math.floor(i / size);
    const col = i % size;
    const cx = col * 100 + 50;
    const cy = row * 100 + 50;
    const half = 29;
    // kind 1 = '/' (bottom-left to top-right), kind 2 = '\' (top-left to bottom-right)
    const x1 = raw === 1 ? cx - half : cx - half;
    const y1 = raw === 1 ? cy + half : cy - half;
    const x2 = raw === 1 ? cx + half : cx + half;
    const y2 = raw === 1 ? cy - half : cy + half;
    out.push({ index: i, row, col, kind: raw, x1, y1, x2, y2 });
  }
  return out;
});

/** Active reflection sparks along focused or matched rays */
const activeSparks = computed(() => {
  const sparks: Array<{ key: string; x: number; y: number; color: string }> = [];
  const seen = new Set<string>();
  for (const ray of visibleRays.value) {
    if (ray.isDimmed) continue;
    if (!ray.isFocused && ray.status !== "matched") continue;
    for (const refPt of ray.simRay.reflections) {
      const k = `${ray.channelId}-${refPt.row}-${refPt.col}`;
      if (seen.has(k)) continue;
      seen.add(k);
      sparks.push({
        key: k,
        x: refPt.x * 100,
        y: refPt.y * 100,
        color: ray.color,
      });
    }
  }
  return sparks;
});

function portGridStyle(port: number): Record<string, string> {
  const info = portInfo(N.value, port);
  if (info.side === "N") return { gridRow: "1", gridColumn: String(info.index1 + 1) };
  if (info.side === "S") return { gridRow: String(N.value + 2), gridColumn: String(info.index1 + 1) };
  if (info.side === "W") return { gridRow: String(info.index1 + 1), gridColumn: "1" };
  return { gridRow: String(info.index1 + 1), gridColumn: String(N.value + 2) };
}

function portButtonStyle(port: number): Record<string, string> {
  const ch = portLookup.value.get(port);
  if (!ch) return {};
  return { "--ch-color": channelColor(ch.colorIndex) };
}

function portAriaLabel(port: number): string {
  const info = portInfo(N.value, port);
  const ch = portLookup.value.get(port);
  if (!ch) return `发射激光端口 ${info.label}`;
  const other = ch.entryPort === port ? portInfo(N.value, ch.exitPort).label : portInfo(N.value, ch.entryPort).label;
  const lenPart = props.blindMode ? "" : `，光程 ${ch.trueLength} 格`;
  return `端口 ${info.label}，通道 ${ch.label}，配对 ${other}${lenPart}`;
}

function cellCrosshair(index: number): boolean {
  const anchor = hoveredCell.value >= 0 ? hoveredCell.value : props.selectedCell;
  if (anchor < 0 || anchor === index) return false;
  const ar = Math.floor(anchor / N.value);
  const ac = anchor % N.value;
  const r = Math.floor(index / N.value);
  const c = index % N.value;
  return ar === r || ac === c;
}

function copySeed() {
  const code = props.puzzle.seed;
  if (!code || typeof navigator === "undefined" || !navigator.clipboard) return;
  navigator.clipboard.writeText(code).then(() => {
    copiedSeed.value = true;
    setTimeout(() => {
      copiedSeed.value = false;
    }, 1800);
  });
}

function onKeydown(e: KeyboardEvent) {
  if (props.keyboardPaused) return;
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
  } else if (e.key === "/" || e.key === "1") {
    e.preventDefault();
    emit("setExplicit", props.selectedCell, 1);
  } else if (e.key === "\\" || e.key === "2") {
    e.preventDefault();
    emit("setExplicit", props.selectedCell, 2);
  } else if (e.key.toLowerCase() === "x" || e.key === "3") {
    e.preventDefault();
    emit("setExplicit", props.selectedCell, 3);
  } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") {
    e.preventDefault();
    emit("eraseCell", props.selectedCell);
  } else if (e.key === " " && tag !== "BUTTON") {
    e.preventDefault();
    emit("cellClick", props.selectedCell, false);
  } else if (e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey)) {
    e.preventDefault();
    emit("undo");
  }
}

onMounted(() => window.addEventListener("keydown", onKeydown));
onUnmounted(() => window.removeEventListener("keydown", onKeydown));
</script>

<template>
  <section
    class="laser-board"
    :class="[`laser-board--${theme}`, { 'is-solved': solved }]"
    aria-label="光学暗箱实验台"
  >
    <header class="laser-board__head">
      <div class="laser-board__meta">
        <span v-if="puzzle.number != null" class="laser-badge laser-badge--chapter">
          #{{ String(puzzle.number).padStart(3, "0") }}
          <small v-if="chapterMeta">第 {{ chapterMeta.roman }} 章 · {{ chapterMeta.title }}</small>
        </span>
        <span v-else class="laser-badge laser-badge--random">
          随机暗箱
          <small v-if="puzzle.seed">{{ puzzle.seed }}</small>
        </span>

        <button
          v-if="puzzle.seed"
          type="button"
          class="laser-seed-copy"
          :title="`复制题目种子 ${puzzle.seed}`"
          @click="copySeed"
        >
          {{ copiedSeed ? "已复制 ✓" : "复制种子" }}
        </button>

        <span class="laser-board__spec">
          {{ N }}×{{ N }} 腔体 · {{ puzzle.mirrors }} 面 45° 斜镜
        </span>
      </div>

      <div class="laser-board__tools">
        <span class="laser-board__coord" aria-live="polite">{{ selectedCoord }}</span>
        <button
          type="button"
          class="laser-theme-btn"
          :aria-pressed="theme === 'darkroom'"
          @click="emit('update:theme', theme === 'paper' ? 'darkroom' : 'paper')"
        >
          {{ theme === "paper" ? "☾ 暗室光学" : "☀ 暖石台面" }}
        </button>
      </div>
    </header>

    <!-- (N + 2) x (N + 2) Optical Bench Frame -->
    <div
      class="laser-bench"
      :style="{ '--grid-n': String(N) }"
      @mouseleave="emit('hoverPort', null); hoveredCell = -1"
    >
      <!-- 4 Corner calibration markers -->
      <span class="laser-corner" style="grid-row: 1; grid-column: 1" aria-hidden="true">+</span>
      <span class="laser-corner" :style="{ gridRow: '1', gridColumn: String(N + 2) }" aria-hidden="true">+</span>
      <span class="laser-corner" :style="{ gridRow: String(N + 2), gridColumn: '1' }" aria-hidden="true">+</span>
      <span class="laser-corner" :style="{ gridRow: String(N + 2), gridColumn: String(N + 2) }" aria-hidden="true">+</span>

      <!-- Perimeter Laser Emitter / Receiver Ports -->
      <template
        v-for="port in [...northPorts, ...eastPorts, ...southPorts, ...westPorts]"
        :key="`port-${port}`"
      >
        <button
          type="button"
          class="laser-port"
          :class="[
            `laser-port--${portInfo(N, port).side.toLowerCase()}`,
            {
              'is-probed': portLookup.has(port),
              'is-matched': portLookup.get(port)?.status === 'matched',
              'is-conflict': portLookup.get(port)?.status === 'conflict',
              'is-focused':
                portLookup.has(port) && focusedChannelId === portLookup.get(port)?.channelId,
              'is-ghost-target': ghostTargetPort === port,
            },
          ]"
          :style="{ ...portGridStyle(port), ...portButtonStyle(port) }"
          :aria-label="portAriaLabel(port)"
          @mouseenter="emit('hoverPort', port)"
          @mouseleave="emit('hoverPort', null)"
          @focus="emit('hoverPort', port)"
          @blur="emit('hoverPort', null)"
          @click="emit('firePort', port)"
        >
          <span class="laser-port__coord">{{ portInfo(N, port).label }}</span>
          <template v-if="portLookup.get(port) as EvaluatedChannel | undefined">
            <span class="laser-port__pill">
              <strong>{{ portLookup.get(port)!.label }}</strong>
              <em v-if="!blindMode">{{ portLookup.get(port)!.trueLength }}</em>
            </span>
          </template>
          <span v-else class="laser-port__emitter" aria-hidden="true" />
        </button>
      </template>

      <!-- Center N x N Dark Chamber -->
      <div
        class="laser-chamber"
        :style="{
          gridRow: `2 / ${N + 2}`,
          gridColumn: `2 / ${N + 2}`,
        }"
      >
        <div
          class="laser-grid"
          role="grid"
          :aria-label="`${N} 乘 ${N} 光学暗箱网格`"
          :aria-rowcount="N"
          :aria-colcount="N"
        >
          <button
            v-for="i in N * N"
            :key="i - 1"
            type="button"
            role="gridcell"
            class="laser-cell"
            :class="{
              'is-selected': !solved && selectedCell === i - 1,
              'is-crosshair': !solved && cellCrosshair(i - 1),
              'has-mirror':
                (showTrueSolution ? solutionCells[i - 1] : marks[i - 1]) === 1 ||
                (showTrueSolution ? solutionCells[i - 1] : marks[i - 1]) === 2,
              'has-empty-mark': !showTrueSolution && marks[i - 1] === 3,
            }"
            :aria-rowindex="Math.floor((i - 1) / N) + 1"
            :aria-colindex="((i - 1) % N) + 1"
            :aria-label="`第 ${Math.floor((i - 1) / N) + 1} 行第 ${((i - 1) % N) + 1} 列`"
            @mouseenter="hoveredCell = i - 1"
            @focus="hoveredCell = i - 1"
            @click="emit('cellClick', i - 1, false)"
            @contextmenu.prevent="emit('cellClick', i - 1, true)"
          >
            <span
              v-if="!showTrueSolution && marks[i - 1] === 3"
              class="laser-cell__cross"
              aria-hidden="true"
            >×</span>
          </button>
        </div>

        <!-- Precision SVG Optical Ray & 45° Mirror Overlay -->
        <svg
          class="laser-svg"
          :viewBox="`0 0 ${N * 100} ${N * 100}`"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <!-- Hover preview ray for unfired port -->
          <polyline
            v-if="hoverPreviewRay"
            class="laser-ray laser-ray--preview"
            :points="verticesToPoints(hoverPreviewRay.vertices)"
          />

          <!-- Probed channel rays -->
          <g
            v-for="ray in visibleRays"
            :key="`ray-${ray.channelId}`"
            class="laser-ray-group"
            :class="[
              `is-${ray.status}`,
              {
                'is-focused': ray.isFocused,
                'is-dimmed': ray.isDimmed,
                'is-pulsing': ray.isPulsing,
              },
            ]"
            :style="{ '--ray-color': ray.color }"
          >
            <polyline
              v-if="ray.status === 'matched' || ray.isFocused"
              class="laser-ray laser-ray--glow"
              :points="ray.pointsAttr"
            />
            <polyline
              class="laser-ray laser-ray--core"
              :points="ray.pointsAttr"
            />
          </g>

          <!-- 45° Double-Sided Silvered Mirrors -->
          <g
            v-for="m in displayedMirrors"
            :key="`mirror-${m.index}-${m.kind}`"
            class="laser-mirror"
          >
            <line
              class="laser-mirror__backing"
              :x1="m.x1"
              :y1="m.y1"
              :x2="m.x2"
              :y2="m.y2"
            />
            <line
              class="laser-mirror__surface"
              :x1="m.x1"
              :y1="m.y1"
              :x2="m.x2"
              :y2="m.y2"
            />
          </g>

          <!-- Specular Reflection Sparks -->
          <circle
            v-for="sp in activeSparks"
            :key="sp.key"
            class="laser-spark"
            :cx="sp.x"
            :cy="sp.y"
            r="6.5"
            :style="{ '--spark-color': sp.color }"
          />
        </svg>
      </div>
    </div>

    <footer class="laser-board__foot">
      <div class="laser-legend">
        <span><i class="laser-legend__line is-solid" /> 实测吻合光路</span>
        <span><i class="laser-legend__line is-dashed" /> 待验证推演光路</span>
        <span><strong>×</strong> 必空排除格</span>
      </div>
      <div class="laser-shortcuts">
        <span><kbd>左键</kbd> 放镜/切换</span>
        <span><kbd>右键</kbd> 标 ×</span>
        <span><kbd>/</kbd><kbd>\</kbd><kbd>X</kbd> 快捷落子</span>
      </div>
    </footer>
  </section>
</template>
