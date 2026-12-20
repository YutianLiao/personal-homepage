export type MirrorKind = 0 | 1 | 2; // 0 = empty '.', 1 = slash '/', 2 = backslash '\'

/** Player board mark: 0 = undecided, 1 = '/', 2 = '\', 3 = '×' (confirmed empty) */
export type MarkState = 0 | 1 | 2 | 3;

export type ToolBrush = "cycle" | "slash" | "backslash" | "empty";

export type ChamberTheme = "paper" | "darkroom";

export type ChapterId = 1 | 2 | 3 | 4 | 5;

export type PortSide = "N" | "E" | "S" | "W";

export interface LaserPuzzle {
  id: string;
  number?: number; // 1..100 for curated campaign puzzles
  chapter?: ChapterId;
  gridSize: number; // 5 | 6 | 7 | 8
  mirrors: number; // 1..16
  grid: string; // N*N chars of '.', '/', '\'
  parShots: number;
  maxBounces: number;
  score: number;
  seed?: string;
}

export interface PuzzleBankData {
  version: number;
  total: number;
  generatedAt: string;
  puzzles: LaserPuzzle[];
}

export interface RayVertex {
  /** Coordinates in cell-unit space (0..N, where cell center is c+0.5, r+0.5) */
  x: number;
  y: number;
}

export interface ReflectionPoint extends RayVertex {
  row: number;
  col: number;
  mirror: 1 | 2;
}

export interface TracedRay {
  entryPort: number;
  exitPort: number;
  length: number;
  bounces: number;
  vertices: RayVertex[];
  reflections: ReflectionPoint[];
  cellsVisited: number[];
}

export interface ProbedChannel {
  channelId: number;
  label: string;
  colorIndex: number;
  entryPort: number;
  exitPort: number;
  trueLength: number;
  trueBounces: number;
}

export type ChannelMatchStatus = "matched" | "conflict" | "hypothesis";

export interface EvaluatedChannel extends ProbedChannel {
  simRay: TracedRay;
  portMatched: boolean;
  lengthMatched: boolean;
  allLocked: boolean;
  status: ChannelMatchStatus;
}

export interface LevelRecord {
  puzzleId: string;
  bestTimeMs: number;
  bestShots: number;
  stars: 1 | 2 | 3;
  attempts: number;
  lastCompletedAt: string;
}

export interface RandomSolveEntry {
  id: string;
  seed: string;
  gridSize: number;
  mirrors: number;
  timeMs: number;
  shots: number;
  parShots: number;
  stars: 1 | 2 | 3;
  completedAt: string;
}

export interface VictorySummary {
  puzzle: LaserPuzzle;
  timeMs: number;
  shotsUsed: number;
  stars: 1 | 2 | 3;
  isNewBestTime: boolean;
  isNewBestShots: boolean;
  counterexamplesUsed: number;
}
