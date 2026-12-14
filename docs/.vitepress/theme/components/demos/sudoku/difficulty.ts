import type { Difficulty } from "./types";

export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard", "expert"];

export interface DifficultyInfo {
  zh: string;
  en: string;
  level: number;
  cluesRange: string;
  desc: string;
  /** Representative 81-cell specimen grid visualizing typical clue density. */
  specimen: string;
}

export const DIFFICULTY_META: Record<Difficulty, DifficultyInfo> = {
  easy: {
    zh: "入门",
    en: "Easy",
    level: 1,
    cluesRange: "约 36–40 已知数",
    desc: "直觉排除即可顺畅推进，适合热身与熟悉操作节奏。",
    specimen:
      "090827040700903002000060000420396081901402306860715029000070000200509008070648030",
  },
  medium: {
    zh: "进阶",
    en: "Medium",
    level: 2,
    cluesRange: "约 30–34 已知数",
    desc: "需要结合区块排除与少量候选笔记，节奏紧凑。",
    specimen:
      "030010090900407805078009200027000050600000008090000420006900780509306002040080060",
  },
  hard: {
    zh: "困难",
    en: "Hard",
    level: 3,
    cluesRange: "约 26–29 已知数",
    desc: "提示更稀疏，常需显性数对、区块删减等中阶推理。",
    specimen:
      "100003706000657000700020000630000070029000450010000032000060004000398000506100003",
  },
  expert: {
    zh: "专家",
    en: "Expert",
    level: 4,
    cluesRange: "约 22–25 已知数",
    desc: "极简线索布局，考验候选网络维护与多步链式推演。",
    specimen:
      "003400200010003070200000006080010009000207000600040010500000008090100060008005900",
  },
};

export const MIXED_SPECIMEN =
  "530070000600195000098000060800060003400803001700020006060000280000419005000080079";

export function difficultyLabel(d: string): string {
  const meta = DIFFICULTY_META[d as Difficulty];
  return meta ? meta.zh : d;
}
