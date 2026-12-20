import { computed, ref } from "vue";
import { CHANNEL_COLORS, channelLabel } from "../chapters";
import {
  decodeGrid,
  marksToMirrors,
  portInfo,
  traceAllPorts,
  traceRay,
  type PerimeterSummary,
} from "../engine/laser-engine";
import type {
  ChannelMatchStatus,
  EvaluatedChannel,
  LaserPuzzle,
  MarkState,
  ProbedChannel,
  ToolBrush,
  TracedRay,
} from "../types";

export interface BoardNotice {
  kind: "info" | "warn" | "success";
  text: string;
}

interface UndoPatch {
  changes: Array<{ index: number; prev: MarkState; next: MarkState }>;
}

export function useLaserGame() {
  const puzzle = ref<LaserPuzzle | null>(null);
  const solutionCells = ref<Uint8Array>(new Uint8Array(0));
  const trueSummary = ref<PerimeterSummary | null>(null);

  const marks = ref<MarkState[]>([]);
  const undoStack = ref<UndoPatch[]>([]);

  const channels = ref<ProbedChannel[]>([]);
  const activeChannelId = ref<number | null>(null);
  const hoveredPort = ref<number | null>(null);
  const pulseChannelId = ref<number | null>(null);

  const selectedCell = ref<number>(0);
  const brush = ref<ToolBrush>("cycle");
  const showHypothesisBeams = ref<boolean>(true);
  const blindMode = ref<boolean>(false);

  const startedAt = ref<number>(0);
  const finalElapsedMs = ref<number | null>(null);
  const solved = ref<boolean>(false);
  const showTrueSolution = ref<boolean>(false);
  const counterexamplesUsed = ref<number>(0);
  const notice = ref<BoardNotice | null>(null);

  let pulseTimer: ReturnType<typeof setTimeout> | null = null;

  const gridSize = computed(() => puzzle.value?.gridSize ?? 6);
  const targetMirrors = computed(() => puzzle.value?.mirrors ?? 0);

  const placedMirrors = computed(() =>
    marks.value.reduce<number>((acc, m) => (m === 1 || m === 2 ? acc + 1 : acc), 0)
  );

  const markedEmptyCount = computed(() =>
    marks.value.reduce<number>((acc, m) => (m === 3 ? acc + 1 : acc), 0)
  );

  const canUndo = computed(() => !solved.value && undoStack.value.length > 0);

  const portChannelMap = computed(() => {
    const map = new Map<number, ProbedChannel>();
    for (const ch of channels.value) {
      map.set(ch.entryPort, ch);
      map.set(ch.exitPort, ch);
    }
    return map;
  });

  const playerMirrorGrid = computed(() => marksToMirrors(marks.value));

  const evaluatedChannels = computed<EvaluatedChannel[]>(() => {
    const N = gridSize.value;
    if (!puzzle.value || marks.value.length !== N * N) return [];
    const activeGrid = showTrueSolution.value ? solutionCells.value : playerMirrorGrid.value;

    return channels.value.map((ch) => {
      const simRay = traceRay(N, activeGrid, ch.entryPort);
      const portMatched = simRay.exitPort === ch.exitPort;
      const lengthMatched = blindMode.value || simRay.length === ch.trueLength;
      let allLocked = true;
      if (!showTrueSolution.value) {
        for (const cellIdx of simRay.cellsVisited) {
          if (marks.value[cellIdx] === 0) {
            allLocked = false;
            break;
          }
        }
      }
      let status: ChannelMatchStatus = "hypothesis";
      if (portMatched && lengthMatched) status = "matched";
      else if (allLocked) status = "conflict";

      return {
        ...ch,
        simRay,
        portMatched,
        lengthMatched,
        allLocked,
        status,
      };
    });
  });

  const matchedChannelsCount = computed(
    () => evaluatedChannels.value.filter((c) => c.status === "matched").length
  );

  const conflictChannelsCount = computed(
    () => evaluatedChannels.value.filter((c) => c.status === "conflict").length
  );

  /** True straight-through channels (`L === N` opposite ports) that still have unmarked cells */
  const clearLineCandidateCells = computed<number[]>(() => {
    if (blindMode.value || !puzzle.value) return [];
    const N = gridSize.value;
    const indices = new Set<number>();
    for (const ch of channels.value) {
      if (ch.trueLength !== N) continue;
      const pA = Math.min(ch.entryPort, ch.exitPort);
      const pB = Math.max(ch.entryPort, ch.exitPort);
      // Vertical clear column: N_c (c) <-> S_c (2N + c)
      if (pA < N && pB === 2 * N + pA) {
        const col = pA;
        for (let r = 0; r < N; r++) {
          const idx = r * N + col;
          if (marks.value[idx] === 0) indices.add(idx);
        }
      }
      // Horizontal clear row: E_r (N + r) <-> W_r (3N + r)
      if (pA >= N && pA < 2 * N && pB === 2 * N + pA) {
        const row = pA - N;
        for (let c = 0; c < N; c++) {
          const idx = row * N + c;
          if (marks.value[idx] === 0) indices.add(idx);
        }
      }
    }
    return Array.from(indices);
  });

  /** Hover preview ray for an unprobed port (simulates through player's current mirrors) */
  const hoverPreviewRay = computed<TracedRay | null>(() => {
    if (!showHypothesisBeams.value || hoveredPort.value === null || !puzzle.value) return null;
    if (portChannelMap.value.has(hoveredPort.value)) return null;
    const N = gridSize.value;
    const activeGrid = showTrueSolution.value ? solutionCells.value : playerMirrorGrid.value;
    return traceRay(N, activeGrid, hoveredPort.value);
  });

  function loadPuzzle(next: LaserPuzzle) {
    if (pulseTimer) {
      clearTimeout(pulseTimer);
      pulseTimer = null;
    }
    const decoded = decodeGrid(next.grid);
    puzzle.value = next;
    solutionCells.value = decoded;
    trueSummary.value = traceAllPorts(next.gridSize, decoded);

    marks.value = Array.from({ length: next.gridSize * next.gridSize }, () => 0 as MarkState);
    undoStack.value = [];
    channels.value = [];
    activeChannelId.value = null;
    hoveredPort.value = null;
    pulseChannelId.value = null;
    selectedCell.value = 0;

    startedAt.value = Date.now();
    finalElapsedMs.value = null;
    solved.value = false;
    showTrueSolution.value = false;
    counterexamplesUsed.value = 0;
    notice.value = null;
  }

  function resetDeductions() {
    if (!puzzle.value || solved.value) return;
    const changes: Array<{ index: number; prev: MarkState; next: MarkState }> = [];
    for (let i = 0; i < marks.value.length; i++) {
      if (marks.value[i] !== 0) {
        changes.push({ index: i, prev: marks.value[i], next: 0 });
      }
    }
    if (!changes.length) return;
    undoStack.value.push({ changes });
    marks.value = marks.value.map(() => 0);
    notice.value = null;
  }

  function applyCellChanges(changes: Array<{ index: number; next: MarkState }>) {
    if (solved.value || !puzzle.value) return;
    const actual: Array<{ index: number; prev: MarkState; next: MarkState }> = [];
    const copy = marks.value.slice();
    for (const { index, next } of changes) {
      const prev = copy[index];
      if (prev === undefined || prev === next) continue;
      copy[index] = next;
      actual.push({ index, prev, next });
    }
    if (!actual.length) return;
    marks.value = copy;
    undoStack.value.push({ changes: actual });
    if (undoStack.value.length > 150) undoStack.value.shift();
    if (notice.value && notice.value.kind !== "success") notice.value = null;
  }

  function clickCell(index: number, rightClick = false) {
    if (solved.value || !puzzle.value) return;
    selectedCell.value = index;
    const cur = marks.value[index] ?? 0;

    let next: MarkState = 0;
    if (rightClick) {
      next = cur === 3 ? 0 : 3;
    } else if (brush.value === "cycle") {
      // Ergonomic 4-state cycle: Blank (0) -> '/' (1) -> '\' (2) -> '×' (3) -> Blank (0)
      next = ((cur + 1) % 4) as MarkState;
    } else if (brush.value === "slash") {
      next = cur === 1 ? 0 : 1;
    } else if (brush.value === "backslash") {
      next = cur === 2 ? 0 : 2;
    } else {
      next = cur === 3 ? 0 : 3;
    }

    applyCellChanges([{ index, next }]);
  }

  function setCellExplicit(index: number, state: MarkState) {
    if (solved.value || !puzzle.value) return;
    selectedCell.value = index;
    const cur = marks.value[index] ?? 0;
    const next: MarkState = cur === state ? 0 : state;
    applyCellChanges([{ index, next }]);
  }

  function autoFillClearLines() {
    if (solved.value || !clearLineCandidateCells.value.length) return;
    const list = clearLineCandidateCells.value.map((index) => ({
      index,
      next: 3 as MarkState,
    }));
    applyCellChanges(list);
    notice.value = {
      kind: "info",
      text: `已根据正对贯通光程（L = ${gridSize.value}）自动标记 ${list.length} 个必空「×」格（可按 ⌘Z 撤销）。`,
    };
  }

  function undo() {
    if (!canUndo.value) return;
    const last = undoStack.value.pop();
    if (!last) return;
    const copy = marks.value.slice();
    for (const { index, prev } of last.changes) {
      copy[index] = prev;
    }
    marks.value = copy;
    notice.value = null;
  }

  function moveSelection(dr: number, dc: number) {
    if (!puzzle.value) return;
    const N = gridSize.value;
    const r = Math.floor(selectedCell.value / N);
    const c = selectedCell.value % N;
    const nr = (r + dr + N) % N;
    const nc = (c + dc + N) % N;
    selectedCell.value = nr * N + nc;
  }

  function triggerPulse(channelId: number) {
    pulseChannelId.value = channelId;
    if (pulseTimer) clearTimeout(pulseTimer);
    pulseTimer = setTimeout(() => {
      if (pulseChannelId.value === channelId) pulseChannelId.value = null;
      pulseTimer = null;
    }, 950);
  }

  function firePort(port: number): ProbedChannel | null {
    if (!puzzle.value || !trueSummary.value) return null;

    const existing = portChannelMap.value.get(port);
    if (existing) {
      activeChannelId.value =
        activeChannelId.value === existing.channelId ? null : existing.channelId;
      triggerPulse(existing.channelId);
      return existing;
    }

    if (solved.value) return null;

    const N = gridSize.value;
    const trueRay = traceRay(N, solutionCells.value, port);
    const id = channels.value.length;
    const ch: ProbedChannel = {
      channelId: id,
      label: channelLabel(id),
      colorIndex: id % CHANNEL_COLORS.length,
      entryPort: port,
      exitPort: trueRay.exitPort,
      trueLength: trueRay.length,
      trueBounces: trueRay.bounces,
    };

    channels.value = [...channels.value, ch];
    activeChannelId.value = id;
    triggerPulse(id);
    if (notice.value && notice.value.kind !== "success") notice.value = null;
    return ch;
  }

  function selectChannel(channelId: number | null) {
    activeChannelId.value = activeChannelId.value === channelId ? null : channelId;
  }

  function verifySubmission():
    | { ok: true; elapsedMs: number; shotsUsed: number }
    | { ok: false } {
    if (!puzzle.value || !trueSummary.value || solved.value) return { ok: false };
    const N = gridSize.value;
    const targetM = targetMirrors.value;

    if (placedMirrors.value !== targetM) {
      notice.value = {
        kind: "warn",
        text: `当前放置了 ${placedMirrors.value} / ${targetM} 面镜子——请恰好放满 ${targetM} 面后再揭盖验光。`,
      };
      return { ok: false };
    }

    // 1. Check already-probed channels first (zero shot penalty!)
    for (const ev of evaluatedChannels.value) {
      const trueLenOk = ev.simRay.length === ev.trueLength;
      if (!ev.portMatched || !trueLenOk) {
        activeChannelId.value = ev.channelId;
        triggerPulse(ev.channelId);
        const entryLbl = portInfo(N, ev.entryPort).label;
        const exitLbl = portInfo(N, ev.exitPort).label;
        notice.value = {
          kind: "warn",
          text: !ev.portMatched
            ? `已测通道 ${ev.label}（${entryLbl} ↔ ${exitLbl}）推演出口尚未吻合，请修正后再提交。`
            : `通道 ${ev.label}（${entryLbl} ↔ ${exitLbl}）出口虽对，但推演光程（${ev.simRay.length} 格）与实测（${ev.trueLength} 格）不符。`,
        };
        return { ok: false };
      }
    }

    // 2. Check all 4N perimeter ports against ground truth
    const playerObs = traceAllPorts(N, playerMirrorGrid.value);
    for (let p = 0; p < 4 * N; p++) {
      if (
        playerObs.pairing[p] !== trueSummary.value.pairing[p] ||
        playerObs.lengths[p] !== trueSummary.value.lengths[p]
      ) {
        counterexamplesUsed.value += 1;
        const counterCh = firePort(p);
        const pLbl = portInfo(N, p).label;
        notice.value = {
          kind: "warn",
          text: `发现反例光束！已自动为你发射端口 ${pLbl}（新通道 ${counterCh?.label ?? ""}），观察虚线推演与实测的差异即可定位偏差。`,
        };
        return { ok: false };
      }
    }

    // 3. 100% Verified Unique Victory!
    const elapsed = Math.max(100, Date.now() - startedAt.value);
    finalElapsedMs.value = elapsed;
    solved.value = true;
    showTrueSolution.value = true;
    activeChannelId.value = null;
    notice.value = {
      kind: "success",
      text: `暗箱破译成功！全部 ${targetM} 面镜子的位置与朝向均完美吻合。`,
    };
    return {
      ok: true,
      elapsedMs: elapsed,
      shotsUsed: channels.value.length,
    };
  }

  return {
    puzzle,
    solutionCells,
    marks,
    channels,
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
    gridSize,
    targetMirrors,
    placedMirrors,
    markedEmptyCount,
    canUndo,
    portChannelMap,
    matchedChannelsCount,
    conflictChannelsCount,
    clearLineCandidateCells,
    hoverPreviewRay,
    loadPuzzle,
    resetDeductions,
    clickCell,
    setCellExplicit,
    autoFillClearLines,
    undo,
    moveSelection,
    firePort,
    selectChannel,
    verifySubmission,
  };
}
