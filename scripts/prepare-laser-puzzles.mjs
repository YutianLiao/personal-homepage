#!/usr/bin/env node
/**
 * Deterministic generator & uniqueness verifier for the 100 curated Laser Box levels.
 * Outputs: docs/.vitepress/theme/data/laser-box/puzzles.json
 *
 * Usage:
 *   node scripts/prepare-laser-puzzles.mjs           # idempotent (skips if valid 100-puzzle bank exists)
 *   node scripts/prepare-laser-puzzles.mjs --force   # regenerate from deterministic seed
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "docs/.vitepress/theme/data/laser-box");
const OUT_FILE = path.join(OUT_DIR, "puzzles.json");
const FORCE = process.argv.includes("--force");

if (!FORCE && fs.existsSync(OUT_FILE)) {
  try {
    const existing = JSON.parse(fs.readFileSync(OUT_FILE, "utf8"));
    if (existing?.version === 1 && Array.isArray(existing.puzzles) && existing.puzzles.length === 100) {
      console.log("Laser Box puzzles already prepared (100). Use --force to rebuild.");
      process.exit(0);
    }
  } catch {
    // rebuild
  }
}

const DR = [1, 0, -1, 0];
const DC = [0, -1, 0, 1];

function entryState(N, port) {
  if (port < N) return [0, port, 0];
  if (port < 2 * N) return [port - N, N - 1, 1];
  if (port < 3 * N) return [N - 1, port - 2 * N, 2];
  return [port - 3 * N, 0, 3];
}

function exitPortFrom(N, r, c) {
  if (r < 0) return c;
  if (c >= N) return N + r;
  if (r >= N) return 2 * N + c;
  return 3 * N + r;
}

function encodeGrid(cells) {
  let s = "";
  for (let i = 0; i < cells.length; i++) {
    s += cells[i] === 1 ? "/" : cells[i] === 2 ? "\\" : ".";
  }
  return s;
}

function traceAllPorts(N, cells) {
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

function has2x2HomogeneousBlock(N, grid) {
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

function countSolutions(N, pairing, lengths, targetMirrors, limit = 2, maxNodes = 45000) {
  const P = 4 * N;
  const size = N * N;
  const board = new Int8Array(size).fill(-1);
  let mirrorsPlaced = 0;
  let unassigned = size;
  let solutions = 0;
  let nodes = 0;

  function tracePartial(p) {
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
    if (exitPortFrom(N, r, c) !== pairing[p] || len !== maxLen) return { fail: true };
    return { done: true };
  }

  function dfs() {
    if (solutions >= limit || ++nodes > maxNodes) return;
    if (mirrorsPlaced > targetMirrors || mirrorsPlaced + unassigned < targetMirrors) return;

    let bestUnknown = -1;
    let bestRem = 1e9;
    for (let p = 0; p < P; p++) {
      const res = tracePartial(p);
      if (res.fail) return;
      if (res.done) continue;
      const rem = lengths[p] - res.len;
      if (rem < bestRem) {
        bestRem = rem;
        bestUnknown = res.unknownIdx;
        if (rem <= 1) break;
      }
    }

    if (bestUnknown === -1) {
      if (mirrorsPlaced === targetMirrors) solutions += 1;
      else if (unassigned > 0) solutions = limit;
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

function createRng(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0 || 0x9e3779b9;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function estimateParShots(N, obs, mirrors) {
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

function computeDifficultyScore(N, mirrors, obs, solverNodes) {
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

// 5 Chapters x 20 Levels = 100 Levels
const CHAPTER_SPECS = [
  {
    chapter: 1,
    minBounces: 1,
    buckets: [
      { N: 5, M: 2, count: 5 },
      { N: 5, M: 3, count: 8 },
      { N: 5, M: 4, count: 7 },
    ],
  },
  {
    chapter: 2,
    minBounces: 2,
    buckets: [
      { N: 6, M: 4, count: 6 },
      { N: 6, M: 5, count: 8 },
      { N: 6, M: 6, count: 6 },
    ],
  },
  {
    chapter: 3,
    minBounces: 2,
    buckets: [
      { N: 6, M: 7, count: 6 },
      { N: 7, M: 7, count: 5 },
      { N: 7, M: 8, count: 5 },
      { N: 7, M: 9, count: 4 },
    ],
  },
  {
    chapter: 4,
    minBounces: 3,
    buckets: [
      { N: 7, M: 10, count: 5 },
      { N: 8, M: 9, count: 3 },
      { N: 8, M: 10, count: 4 },
      { N: 8, M: 11, count: 4 },
      { N: 8, M: 12, count: 4 },
    ],
  },
  {
    chapter: 5,
    minBounces: 3,
    buckets: [
      { N: 8, M: 13, count: 5 },
      { N: 8, M: 14, count: 5 },
      { N: 8, M: 15, count: 5 },
      { N: 8, M: 16, count: 5 },
    ],
  },
];

const rng = createRng("LASER-BOX-YUTIAN-LIAO-V1-2026");
const seenGrids = new Set();
const allPuzzles = [];

for (const chSpec of CHAPTER_SPECS) {
  const chapterPool = [];
  for (const bucket of chSpec.buckets) {
    const candidates = [];
    const targetCandidates = bucket.count * 2;
    let guard = 0;

    while (candidates.length < targetCandidates && guard < 15000) {
      guard++;
      const { N, M } = bucket;
      const grid = new Uint8Array(N * N);
      const indices = Array.from({ length: N * N }, (_, i) => i);
      for (let i = 0; i < M; i++) {
        const j = i + Math.floor(rng() * (indices.length - i));
        [indices[i], indices[j]] = [indices[j], indices[i]];
        grid[indices[i]] = rng() < 0.5 ? 1 : 2;
      }

      if (has2x2HomogeneousBlock(N, grid)) continue;
      const encoded = encodeGrid(grid);
      if (seenGrids.has(encoded)) continue;

      const obs = traceAllPorts(N, grid);
      if (obs.maxBounces < chSpec.minBounces) continue;

      let allTouched = true;
      for (let i = 0; i < N * N; i++) {
        if (!obs.touched[i]) {
          allTouched = false;
          break;
        }
      }
      if (!allTouched) continue;

      const solved = countSolutions(N, obs.pairing, obs.lengths, M, 2, 42000);
      if (solved.aborted || solved.solutions !== 1) continue;

      seenGrids.add(encoded);
      candidates.push({
        chapter: chSpec.chapter,
        gridSize: N,
        mirrors: M,
        grid: encoded,
        parShots: estimateParShots(N, obs, M),
        maxBounces: obs.maxBounces,
        score: computeDifficultyScore(N, M, obs, solved.nodes),
      });
    }

    if (candidates.length < bucket.count) {
      throw new Error(`Insufficient candidates for Ch.${chSpec.chapter} ${bucket.N}x${bucket.N} M=${bucket.M}`);
    }

    // Sort bucket candidates by score and pick evenly spaced items across the distribution
    candidates.sort((a, b) => a.score - b.score);
    for (let k = 0; k < bucket.count; k++) {
      const pickIdx = Math.min(
        candidates.length - 1,
        Math.round((k * (candidates.length - 1)) / Math.max(1, bucket.count - 1))
      );
      chapterPool.push(candidates[pickIdx]);
      // Ensure no duplicate index picked if rounding collides
      candidates.splice(pickIdx, 1);
    }
  }

  // Sort all 20 levels in this chapter monotonically by deductive difficulty score!
  chapterPool.sort((a, b) => a.score - b.score || a.mirrors - b.mirrors);
  allPuzzles.push(...chapterPool);
}

if (allPuzzles.length !== 100) {
  throw new Error(`Expected 100 puzzles, generated ${allPuzzles.length}`);
}

const numbered = allPuzzles.map((p, idx) => {
  const number = idx + 1;
  const id = `LB-${String(number).padStart(3, "0")}`;
  return {
    id,
    number,
    chapter: p.chapter,
    gridSize: p.gridSize,
    mirrors: p.mirrors,
    grid: p.grid,
    parShots: p.parShots,
    maxBounces: p.maxBounces,
    score: p.score,
  };
});

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.writeFileSync(
  OUT_FILE,
  JSON.stringify(
    {
      version: 1,
      total: numbered.length,
      generatedAt: "2026-12-21T00:00:00.000Z",
      puzzles: numbered,
    },
    null,
    2
  ) + "\n",
  "utf8"
);

console.log(
  `Prepared ${numbered.length} verified unique Laser Box puzzles → ${path.relative(ROOT, OUT_FILE)}`
);
