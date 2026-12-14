import type { TokenizerCardMeta, TokenizerModule } from "./types";

/**
 * Lightweight metadata for the algorithm picker, comparison chart and doc header.
 * Ordered by granularity: finest (byte) → coarsest (whitespace word).
 * No heavy imports here — algorithm modules load on demand via `loadTokenizerModule`.
 */
export const TOKENIZER_META: TokenizerCardMeta[] = [
  {
    id: "byte",
    name: "Byte",
    label: "字节分词",
    family: "字节级",
    tier: "byte",
    tagline: "固定 256 词表，按 UTF-8 字节逐一编码，永无未登录词",
    models: "ByT5 · byte-level 基座",
    vocab: "256",
    complexity: "O(n)"
  },
  {
    id: "character",
    name: "Character",
    label: "字符分词",
    family: "字符级",
    tier: "char",
    tagline: "按 Unicode 码点切分，每个文字或 emoji 自成一个 token",
    models: "char-RNN · CANINE",
    vocab: "数千",
    complexity: "O(n)"
  },
  {
    id: "bpe",
    name: "BPE",
    label: "字节对编码",
    family: "子词",
    tier: "subword",
    tagline: "自底向上按频率合并相邻字节对，GPT 系列核心分词器",
    models: "GPT-4 · GPT-4o",
    vocab: "100k / 200k",
    complexity: "≈ O(n)",
    needsVocab: true
  },
  {
    id: "wordpiece",
    name: "WordPiece",
    label: "最长匹配",
    family: "子词",
    tier: "subword",
    tagline: "从左到右贪心查找词表最长前缀，用 ## 标记词中续接片段",
    models: "BERT · DistilBERT",
    vocab: "30,522",
    complexity: "O(n · L)",
    needsVocab: true
  },
  {
    id: "unigram",
    name: "Unigram",
    label: "概率切分",
    family: "子词",
    tier: "subword",
    tagline: "基于一元语言模型与 Viterbi 动态规划，寻找最大概率切分",
    models: "T5 · ALBERT · XLNet",
    vocab: "演示词表",
    complexity: "O(n · L)"
  },
  {
    id: "whitespace",
    name: "Whitespace",
    label: "空格分词",
    family: "词级",
    tier: "word",
    tagline: "仅按空白字符断开的最简基线，直观暴露标点与中文分词难题",
    models: "早期 NLP · 教学基线",
    vocab: "开放、无上限",
    complexity: "O(n)"
  }
];

export function getTokenizerMeta(id: string): TokenizerCardMeta | undefined {
  return TOKENIZER_META.find((m) => m.id === id);
}

const loaders: Record<string, () => Promise<TokenizerModule>> = {
  whitespace: () => import("./whitespace").then((m) => m.whitespaceTokenizer),
  character: () => import("./character").then((m) => m.characterTokenizer),
  byte: () => import("./byte").then((m) => m.byteTokenizer),
  unigram: () => import("./unigram").then((m) => m.unigramTokenizer),
  bpe: () => import("./bpe").then((m) => m.bpeTokenizer),
  wordpiece: () => import("./wordpiece").then((m) => m.wordpieceTokenizer)
};

const moduleCache = new Map<string, TokenizerModule>();

export async function loadTokenizerModule(
  id: string
): Promise<TokenizerModule | undefined> {
  const cached = moduleCache.get(id);
  if (cached) return cached;
  const loader = loaders[id];
  if (!loader) return undefined;
  const mod = await loader();
  moduleCache.set(id, mod);
  return mod;
}

export type {
  Token,
  TokenKind,
  TokenizerMeta,
  TokenizerCardMeta,
  TokenizerExperiment,
  TokenizerViewMode,
  TokenizerColorMode,
  GranularityTier,
  BpeEncodingId
} from "./types";
