import { autoGridSizeForMirrors, GLOBAL_MAX_MIRRORS, GRID_MAX_MIRRORS } from "../chapters";
import type { LaserPuzzle, MarkState, MirrorKind, PortSide, RayVertex, ReflectionPoint, TracedRay } from "../types";

/**
 * Port indexing convention (human-aligned row/col coordinates!):
 * - North (Top):    0 .. N-1         -> N1 .. NN (left to right, col = port)
 * - East  (Right):  N .. 2N-1        -> E1 .. EN (top to bottom, row = port - N)
 * - South (Bottom): 2N .. 3N-1       -> S1 .. SN (left to right, col = port - 2N)
 * - West  (Left):   3N .. 4N-1       -> W1 .. WN (top to bottom, row = port - 3N)
 *
 * Directions: 0 = South (↓), 1 = West (←), 2 = North (↑), 3 = East (→)
 * - Slash '/' (1):     S(0)<->W(1), N(2)<->E(3) => dir ^ 1
 * - Backslash '\' (2): S(0)<->E(3), W(1)<->N(2) => 3 - dir
 */

const DR = [1, 0, -1, 0] as const;
const DC = [0, -1, 0, 1] as const;

export function reflectDir(dir: number, mirror: MirrorKind): number {
  if (mirror === 1) return dir ^ 1;
  if (mirror === 2) return 3 - dir;
  return dir;
}

export function portInfo(N: number, port: number): { side: PortSide; index1: number; label: string } {
  if (port < N) {
    const k = port + 1;
    return { side: "N", index1: k, label: `N${k}` };
  }
  if (port < 2 * N) {
    const k = port - N + 1;
    return { side: "E", index1: k, label: `E${k}` };
  }
  if (port < 3 * N) {
    const k = port - 2 * N + 1;
    return { side: "S", index1: k, label: `S${k}` };
  }
  const k = port - 3 * N + 1;
  return { side: "W", index1: k, label: `W${k}` };
}

export function portBoundaryPoint(N: number, port: number): RayVertex {
  if (port < N) return { x: port + 0.5, y: 0 };
  if (port < 2 * N) return { x: N, y: port - N + 0.5 };
  if (port < 3 * N) return { x: port - 2 * N + 0.5, y: N };
  return { x: 0, y: port - 3 * N + 0.5 };
}

export function entryState(N: number, port: number): [number, number, number] {
  if (port < N) return [0, port, 0];
  if (port < 2 * N) return [port - N, N - 1, 1];
  if (port < 3 * N) return [N - 1, port - 2 * N, 2];
  return [port - 3 * N, 0, 3];
}

export function exitPortFrom(N: number, r: number, c: number): number {
  if (r < 0) return c;
  if (c >= N) return N + r;
  if (r >= N) return 2 * N + c;
  return 3 * N + r;
}

export function decodeGrid(str: string): Uint8Array {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    out[i] = ch === "/" ? 1 : ch === "\\" ? 2 : 0;
  }
  return out;
}

export function encodeGrid(cells: ArrayLike<number>): string {
  let s = "";
  for (let i = 0; i < cells.length; i++) {
    const v = cells[i];
    s += v === 1 ? "/" : v === 2 ? "\\" : ".";
  }
  return s;
}

export function marksToMirrors(marks: ArrayLike<MarkState>): Uint8Array {
  const out = new Uint8Array(marks.length);
  for (let i = 0; i < marks.length; i++) {
    const m = marks[i];
    out[i] = m === 1 || m === 2 ? m : 0;
  }
  return out;
}

export function traceRay(N: number, cells: ArrayLike<number>, entryPort: number): TracedRay {
  const vertices: RayVertex[] = [portBoundaryPoint(N, entryPort)];
  const reflections: ReflectionPoint[] = [];
  const cellsVisited: number[] = [];

  let [r, c, dir] = entryState(N, entryPort);
  let length = 0;
  let bounces = 0;

  while (r >= 0 && r < N && c >= 0 && c < N) {
    const idx = r * N + c;
    cellsVisited.push(idx);
    length++;
    const raw = cells[idx];
    const cell: MirrorKind = raw === 1 ? 1 : raw === 2 ? 2 : 0;
    if (cell === 1 || cell === 2) {
      const pt = { x: c + 0.5, y: r + 0.5 };
      vertices.push(pt);
      reflections.push({ ...pt, row: r, col: c, mirror: cell });
      dir = reflectDir(dir, cell);
      bounces++;
    }
    r += DR[dir];
    c += DC[dir];
  }

  const outPort = exitPortFrom(N, r, c);
  vertices.push(portBoundaryPoint(N, outPort));

  return {
    entryPort,
    exitPort: outPort,
    length,
    bounces,
    vertices,
    reflections,
    cellsVisited,
  };
}

export interface PerimeterSummary {
  pairing: Int32Array;
  lengths: Int32Array;
  bounces: Int32Array;
  touched: Uint8Array;
  maxBounces: number;
}

export function traceAllPorts(N: number, cells: ArrayLike<number>): PerimeterSummary {
  const P = 4 * N;
  const pairing = new Int32Array(P).fill(-1);
  const lengths = new Int32Array(P);
  const bounces = new Int32Array(P);
  const touched = new Uint8Array(N * N);
  let maxBounces = 0;

  for (let p = 0; p < P; p++) {
    if (pairing[p] !== -1) continue;
    let [r, c, dir] = entryState(N, p);
    let len = 0;
    let bnc = 0;
    while (r >= 0 && r < N && c >= 0 && c < N) {
      const idx = r * N + c;
      touched[idx] = 1;
      len++;
      const cell = cells[idx];
      if (cell === 1) {
        dir = dir ^ 1;
        bnc++;
      } else if (cell === 2) {
        dir = 3 - dir;
        bnc++;
      }
      r += DR[dir];
      c += DC[dir];
    }
    const q = exitPortFrom(N, r, c);
    pairing[p] = q;
    pairing[q] = p;
    lengths[p] = len;
    lengths[q] = len;
    bounces[p] = bnc;
    bounces[q] = bnc;
    if (bnc > maxBounces) maxBounces = bnc;
  }

  return { pairing, lengths, bounces, touched, maxBounces };
}

export function has2x2HomogeneousBlock(N: number, grid: ArrayLike<number>): boolean {
  for (let r = 0; r < N - 1; r++) {
    for (let c = 0; c < N - 1; c++) {
      const v = grid[r * N + c];
      if (
        (v === 1 || v === 2) &&
        grid[r * N + c + 1] === v &&
        grid[(r + 1) * N + c] === v &&
        grid[(r + 1) * N + c + 1] === v
      ) {
        return true;
      }
    }
  }
  return false;
}

/**
 * Exact MRV + ToF-pruned uniqueness solver.
 * Counts valid mirror configurations matching the active ports in `activePorts` (defaults to all 4N ports).
 */
export function countSolutions(
  N: number,
  pairing: ArrayLike<number>,
  lengths: ArrayLike<number>,
  targetMirrors: number,
  limit = 2,
  maxNodes = 45000,
  activePorts?: ArrayLike<number>
): { solutions: number; nodes: number; aborted: boolean } {
  const P = 4 * N;
  const size = N * N;
  const board = new Int8Array(size).fill(-1);
  let mirrorsPlaced = 0;
  let unassigned = size;
  let solutions = 0;
  let nodes = 0;

  const portsToCheck: number[] = [];
  if (activePorts) {
    for (let i = 0; i < activePorts.length; i++) portsToCheck.push(activePorts[i]);
  } else {
    for (let p = 0; p < P; p++) portsToCheck.push(p);
  }

  function tracePartial(p: number): { fail?: boolean; done?: boolean; unknownIdx?: number; len?: number } {
    let [r, c, dir] = entryState(N, p);
    let len = 0;
    const maxLen = lengths[p];
    while (r >= 0 && r < N && c >= 0 && c < N) {
      const idx = r * N + c;
      const cell = board[idx];
      if (cell === -1) return { unknownIdx: idx, len };
      len++;
      if (len > maxLen) return { fail: true };
      if (cell === 1) dir = dir ^ 1;
      else if (cell === 2) dir = 3 - dir;
      r += DR[dir];
      c += DC[dir];
    }
    if (exitPortFrom(N, r, c) !== pairing[p] || len !== maxLen) {
      return { fail: true };
    }
    return { done: true };
  }

  function dfs() {
    if (solutions >= limit || ++nodes > maxNodes) return;
    if (mirrorsPlaced > targetMirrors || mirrorsPlaced + unassigned < targetMirrors) return;

    let bestUnknown = -1;
    let bestRem = 1e9;

    for (let i = 0; i < portsToCheck.length; i++) {
      const p = portsToCheck[i];
      const res = tracePartial(p);
      if (res.fail) return;
      if (res.done) continue;
      const rem = lengths[p] - (res.len ?? 0);
      if (rem < bestRem) {
        bestRem = rem;
        bestUnknown = res.unknownIdx!;
        if (rem <= 1) break;
      }
    }

    if (bestUnknown === -1) {
      if (mirrorsPlaced === targetMirrors) {
        solutions += 1;
      } else if (unassigned > 0) {
        // Remaining mirrors can go in untouched cells in >= 2 orientations
        solutions = limit;
      }
      return;
    }

    unassigned--;

    if (mirrorsPlaced + unassigned >= targetMirrors) {
      board[bestUnknown] = 0;
      dfs();
    }
    if (solutions < limit && nodes <= maxNodes && mirrorsPlaced + 1 <= targetMirrors) {
      mirrorsPlaced++;
      board[bestUnknown] = 1;
      dfs();
      if (solutions < limit && nodes <= maxNodes) {
        board[bestUnknown] = 2;
        dfs();
      }
      mirrorsPlaced--;
    }

    board[bestUnknown] = -1;
    unassigned++;
  }

  dfs();
  return { solutions, nodes, aborted: nodes > maxNodes };
}

/** Deterministic 32-bit PRNG (Mulberry32) from string seed */
export function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function createRng(seed: string | number): () => number {
  let a = typeof seed === "number" ? seed >>> 0 : hashSeed(seed);
  if (a === 0) a = 0x9e3779b9;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function estimateParShots(N: number, obs: PerimeterSummary, mirrors: number): number {
  // Total unique pairings is 2N. Estimate informative subset needed + 1 human buffer.
  const totalPairs = 2 * N;
  let clearLines = 0;
  for (let c = 0; c < N; c++) {
    if (obs.pairing[c] === 2 * N + c && obs.lengths[c] === N) clearLines++;
  }
  for (let r = 0; r < N; r++) {
    if (obs.pairing[3 * N + r] === N + r && obs.lengths[3 * N + r] === N) clearLines++;
  }
  const base = Math.ceil(N * 0.85 + mirrors * 0.52 - clearLines * 0.2);
  return Math.max(Math.min(4, totalPairs), Math.min(totalPairs - 1, base));
}

export function computeDifficultyScore(
  N: number,
  mirrors: number,
  obs: PerimeterSummary,
  solverNodes: number
): number {
  let clearLines = 0;
  let chicanePairs = 0;
  for (let c = 0; c < N; c++) {
    if (obs.pairing[c] === 2 * N + c) {
      if (obs.lengths[c] === N) clearLines++;
      else chicanePairs++;
    }
  }
  for (let r = 0; r < N; r++) {
    if (obs.pairing[3 * N + r] === N + r) {
      if (obs.lengths[3 * N + r] === N) clearLines++;
      else chicanePairs++;
    }
  }

  let multiBounceWeight = 0;
  for (let p = 0; p < 4 * N; p++) {
    if (p < obs.pairing[p]) {
      const b = obs.bounces[p];
      if (b >= 2) multiBounceWeight += (b - 1) * (b - 1);
    }
  }

  const raw =
    N * 18 +
    mirrors * 26 +
    multiBounceWeight * 4.2 +
    chicanePairs * 18 +
    Math.log2(1 + solverNodes) * 14 -
    clearLines * 8;

  return Math.max(10, Math.round(raw * 10) / 10);
}

export function makeRandomSeedCode(N: number, M: number): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let token = "";
  for (let i = 0; i < 4; i++) {
    token += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `${N}X${N}-M${M}-${token}`;
}

export function parseSeedHeader(rawSeed: string): { gridSize?: number; mirrors?: number; clean: string } {
  const clean = rawSeed.trim().toUpperCase();
  const m = clean.match(/^([5-8])X\1-M(\d{1,2})-[A-Z0-9]{2,10}$/);
  if (!m) return { clean };
  const N = Number(m[1]);
  const maxM = GRID_MAX_MIRRORS[N] ?? GLOBAL_MAX_MIRRORS;
  const M = Math.max(1, Math.min(maxM, Number(m[2])));
  return { gridSize: N, mirrors: M, clean };
}

/**
 * Time-sliced non-blocking unique puzzle generator (`<= 8 ms` per frame slice)
 * Guarantees:
 * 1. Exact `mirrors` count (`1 .. 16`)
 * 2. 100% cells illuminated by perimeter rays (zero blind optical cavities)
 * 3. `countSolutions === 1` (strict zero-guessing deductive uniqueness!)
 */
export async function generateRandomPuzzleAsync(opts: {
  mirrors: number;
  gridSize?: number | "auto";
  seed?: string;
}): Promise<LaserPuzzle> {
  const parsed = opts.seed ? parseSeedHeader(opts.seed) : null;
  const N =
    parsed?.gridSize ??
    (opts.gridSize && opts.gridSize !== "auto"
      ? opts.gridSize
      : autoGridSizeForMirrors(opts.mirrors));
  const maxForGrid = GRID_MAX_MIRRORS[N] ?? GLOBAL_MAX_MIRRORS;
  const M = Math.max(1, Math.min(maxForGrid, parsed?.mirrors ?? opts.mirrors));
  const seed = parsed?.clean || makeRandomSeedCode(N, M);
  const rng = createRng(seed);

  const maxAttempts = 400;
  let sliceStart = typeof performance !== "undefined" ? performance.now() : Date.now();

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    if (now - sliceStart > 8) {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      sliceStart = typeof performance !== "undefined" ? performance.now() : Date.now();
    }

    const grid = new Uint8Array(N * N);
    const indices = Array.from({ length: N * N }, (_, i) => i);
    for (let i = 0; i < M; i++) {
      const j = i + Math.floor(rng() * (indices.length - i));
      const tmp = indices[i];
      indices[i] = indices[j];
      indices[j] = tmp;
      grid[indices[i]] = rng() < 0.5 ? 1 : 2;
    }

    if (has2x2HomogeneousBlock(N, grid)) continue;

    const obs = traceAllPorts(N, grid);
    let allTouched = true;
    for (let i = 0; i < N * N; i++) {
      if (!obs.touched[i]) {
        allTouched = false;
        break;
      }
    }
    if (!allTouched) continue;

    const solved = countSolutions(N, obs.pairing, obs.lengths, M, 2, 36000);
    if (!solved.aborted && solved.solutions === 1) {
      return {
        id: `RND-${seed}`,
        gridSize: N,
        mirrors: M,
        grid: encodeGrid(grid),
        parShots: estimateParShots(N, obs, M),
        maxBounces: obs.maxBounces,
        score: computeDifficultyScore(N, M, obs, solved.nodes),
        seed,
      };
    }
  }

  throw new Error("当前参数下未能及时构造唯一解暗箱，请重试一次。");
}
