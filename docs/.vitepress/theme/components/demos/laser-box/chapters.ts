import type { ChapterId } from "./types";

export interface ChapterMeta {
  id: ChapterId;
  roman: string;
  title: string;
  en: string;
  rangeLabel: string;
  startNumber: number;
  endNumber: number;
  gridLabel: string;
  mirrorRange: string;
  summary: string;
}

export const CHAPTERS: ChapterMeta[] = [
  {
    id: 1,
    roman: "I",
    title: "初识光路",
    en: "First Reflections",
    rangeLabel: "#001 – #020",
    startNumber: 1,
    endNumber: 20,
    gridLabel: "5×5",
    mirrorRange: "2–4 面镜",
    summary: "利用正对贯通光程（L = N）整行整列排空，结合边缘单次 90° 偏折快速锁定镜位。",
  },
  {
    id: 2,
    roman: "II",
    title: "折返与耦合",
    en: "Coupled Bends",
    rangeLabel: "#021 – #040",
    startNumber: 21,
    endNumber: 40,
    gridLabel: "6×6",
    mirrorRange: "4–6 面镜",
    summary: "识别双镜 U 型回环与 Z 字阶梯偏折，通过纵横交叉光束共同验证同一块核心镜面的朝向。",
  },
  {
    id: 3,
    roman: "III",
    title: "迂回干涉",
    en: "Chicane Detours",
    rangeLabel: "#041 – #060",
    startNumber: 41,
    endNumber: 60,
    gridLabel: "6×6 · 7×7",
    mirrorRange: "6–9 面镜",
    summary: "小心看似正对射出但 L > N 的四镜迂回弯道，配合剩余镜数上限反推隐藏拐点。",
  },
  {
    id: 4,
    roman: "IV",
    title: "深腔迷宫",
    en: "Deep Cavity",
    rangeLabel: "#061 – #080",
    startNumber: 61,
    endNumber: 80,
    gridLabel: "7×7 · 8×8",
    mirrorRange: "9–12 面镜",
    summary: "光线深入暗箱腹地经历 3～5 次连续折射，善用盒内实时推演虚线排查多分支假设。",
  },
  {
    id: 5,
    roman: "V",
    title: "宗师暗箱",
    en: "Grandmaster Bench",
    rangeLabel: "#081 – #100",
    startNumber: 81,
    endNumber: 100,
    gridLabel: "8×8",
    mirrorRange: "12–16 面镜",
    summary: "25% 临界光学密度下的高阶演绎试炼，多束长光程轨迹交织联立，挑战极简探测星级。",
  },
];

export const GLOBAL_MAX_MIRRORS = 16;

export const GRID_MAX_MIRRORS: Record<number, number> = {
  5: 6,
  6: 9,
  7: 12,
  8: 16,
};

/** 16 distinct optical channel colors (harmonized for both Paper Lab and Darkroom themes) */
export const CHANNEL_COLORS = [
  "#be123c", // 0  Ruby He-Ne
  "#1d4ed8", // 1  Sapphire
  "#047857", // 2  Emerald
  "#b45309", // 3  Amber
  "#7e22ce", // 4  Violet
  "#0e7490", // 5  Cyan-Teal
  "#c2410c", // 6  Vermilion
  "#4338ca", // 7  Indigo
  "#15803d", // 8  Forest
  "#a21caf", // 9  Magenta
  "#0369a1", // 10 Cerulean
  "#a16207", // 11 Ochre
  "#9f1239", // 12 Crimson
  "#6d28d9", // 13 Amethyst
  "#0f766e", // 14 Deep Teal
  "#9a3412", // 15 Rust
] as const;

export function channelLabel(index: number): string {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // skip I & O for crisp legibility next to digits
  if (index < letters.length) return letters[index];
  return `${letters[index % letters.length]}${Math.floor(index / letters.length) + 1}`;
}

export function autoGridSizeForMirrors(mirrors: number): number {
  if (mirrors <= 4) return 5;
  if (mirrors <= 7) return 6;
  if (mirrors <= 11) return 7;
  return 8;
}
