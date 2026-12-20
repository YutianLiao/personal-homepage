import { computed, readonly, ref } from "vue";
import { CHAPTERS } from "../chapters";
import type { ChapterId, LaserPuzzle, LevelRecord, RandomSolveEntry } from "../types";

const RECORDS_KEY = "laser-box-records-v1";
const RANDOM_KEY = "laser-box-random-v1";
const MAX_RANDOM_HISTORY = 100;

interface PersistedLaserBundle {
  version: 1;
  records: Record<string, LevelRecord>;
  randomHistory: RandomSolveEntry[];
}

function loadRecords(): Record<string, LevelRecord> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LevelRecord>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function loadRandomHistory(): RandomSolveEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(RANDOM_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RandomSolveEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const recordsMap = ref<Record<string, LevelRecord>>(loadRecords());
const randomList = ref<RandomSolveEntry[]>(loadRandomHistory());

function persistAll() {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(RECORDS_KEY, JSON.stringify(recordsMap.value));
    localStorage.setItem(
      RANDOM_KEY,
      JSON.stringify(randomList.value.slice(0, MAX_RANDOM_HISTORY))
    );
  } catch {
    /* ignore storage quota */
  }
}

export function computeStars(
  shotsUsed: number,
  parShots: number,
  gridSize: number,
  counterexamplesUsed: number
): 1 | 2 | 3 {
  if (counterexamplesUsed === 0 && shotsUsed <= parShots) return 3;
  if (counterexamplesUsed <= 1 && shotsUsed <= Math.min(2 * gridSize, parShots + 3)) return 2;
  return 1;
}

export function useLaserRecords() {
  function refresh() {
    recordsMap.value = loadRecords();
    randomList.value = loadRandomHistory();
  }

  function getLevelRecord(puzzleId: string): LevelRecord | undefined {
    return recordsMap.value[puzzleId];
  }

  const completedCount = computed(() => Object.keys(recordsMap.value).length);

  const totalStars = computed(() =>
    Object.values(recordsMap.value).reduce((acc, r) => acc + (r.stars || 0), 0)
  );

  const threeStarCount = computed(
    () => Object.values(recordsMap.value).filter((r) => r.stars === 3).length
  );

  const randomSolvedCount = computed(() => randomList.value.length);

  const chapterStats = computed(() =>
    CHAPTERS.map((ch) => {
      let solved = 0;
      let stars = 0;
      for (let num = ch.startNumber; num <= ch.endNumber; num++) {
        const id = `LB-${String(num).padStart(3, "0")}`;
        const rec = recordsMap.value[id];
        if (rec) {
          solved++;
          stars += rec.stars;
        }
      }
      return {
        chapterId: ch.id as ChapterId,
        solved,
        total: ch.endNumber - ch.startNumber + 1,
        stars,
        maxStars: (ch.endNumber - ch.startNumber + 1) * 3,
      };
    })
  );

  function findNextUnsolvedNumber(afterNumber = 0): number {
    for (let n = afterNumber + 1; n <= 100; n++) {
      const id = `LB-${String(n).padStart(3, "0")}`;
      if (!recordsMap.value[id]) return n;
    }
    for (let n = 1; n <= afterNumber; n++) {
      const id = `LB-${String(n).padStart(3, "0")}`;
      if (!recordsMap.value[id]) return n;
    }
    return Math.min(100, afterNumber + 1);
  }

  function recordVictory(
    puzzle: LaserPuzzle,
    timeMs: number,
    shotsUsed: number,
    stars: 1 | 2 | 3
  ): { isNewBestTime: boolean; isNewBestShots: boolean } {
    const nowIso = new Date().toISOString();

    if (puzzle.number != null) {
      const prev = recordsMap.value[puzzle.id];
      const isNewBestTime = !prev || timeMs < prev.bestTimeMs;
      const isNewBestShots = !prev || shotsUsed < prev.bestShots;

      recordsMap.value = {
        ...recordsMap.value,
        [puzzle.id]: {
          puzzleId: puzzle.id,
          bestTimeMs: prev ? Math.min(prev.bestTimeMs, timeMs) : timeMs,
          bestShots: prev ? Math.min(prev.bestShots, shotsUsed) : shotsUsed,
          stars: prev ? (Math.max(prev.stars, stars) as 1 | 2 | 3) : stars,
          attempts: (prev?.attempts ?? 0) + 1,
          lastCompletedAt: nowIso,
        },
      };
      persistAll();
      return { isNewBestTime, isNewBestShots };
    }

    const entry: RandomSolveEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      seed: puzzle.seed || puzzle.id,
      gridSize: puzzle.gridSize,
      mirrors: puzzle.mirrors,
      timeMs,
      shots: shotsUsed,
      parShots: puzzle.parShots,
      stars,
      completedAt: nowIso,
    };
    randomList.value = [entry, ...randomList.value].slice(0, MAX_RANDOM_HISTORY);
    persistAll();
    return { isNewBestTime: true, isNewBestShots: true };
  }

  function exportBackup() {
    if (typeof window === "undefined") return;
    const payload: PersistedLaserBundle = {
      version: 1,
      records: recordsMap.value,
      randomHistory: randomList.value,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `laser-box-records-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importBackup(file: File): Promise<string> {
    const text = await file.text();
    const parsed = JSON.parse(text) as Partial<PersistedLaserBundle>;
    if (!parsed || typeof parsed !== "object" || !parsed.records) {
      throw new Error("无效的备份文件格式");
    }
    const merged: Record<string, LevelRecord> = { ...recordsMap.value };
    for (const [id, rec] of Object.entries(parsed.records)) {
      if (!rec || typeof rec.bestTimeMs !== "number") continue;
      const cur = merged[id];
      if (!cur) {
        merged[id] = rec;
      } else {
        merged[id] = {
          puzzleId: id,
          bestTimeMs: Math.min(cur.bestTimeMs, rec.bestTimeMs),
          bestShots: Math.min(cur.bestShots, rec.bestShots),
          stars: Math.max(cur.stars, rec.stars) as 1 | 2 | 3,
          attempts: Math.max(cur.attempts, rec.attempts),
          lastCompletedAt:
            cur.lastCompletedAt > rec.lastCompletedAt
              ? cur.lastCompletedAt
              : rec.lastCompletedAt,
        };
      }
    }
    recordsMap.value = merged;
    if (Array.isArray(parsed.randomHistory)) {
      const seen = new Set(randomList.value.map((e) => e.id));
      const combined = [...randomList.value];
      for (const item of parsed.randomHistory) {
        if (item?.id && !seen.has(item.id)) {
          seen.add(item.id);
          combined.push(item);
        }
      }
      randomList.value = combined.slice(0, MAX_RANDOM_HISTORY);
    }
    persistAll();
    return `已合并 ${Object.keys(recordsMap.value).length} 关通关记录`;
  }

  return {
    records: readonly(recordsMap),
    randomHistory: readonly(randomList),
    completedCount,
    totalStars,
    threeStarCount,
    randomSolvedCount,
    chapterStats,
    refresh,
    getLevelRecord,
    findNextUnsolvedNumber,
    recordVictory,
    exportBackup,
    importBackup,
  };
}
