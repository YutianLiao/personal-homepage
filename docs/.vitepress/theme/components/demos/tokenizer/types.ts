export type TokenKind = "word" | "char" | "byte" | "subword" | "special" | "space" | "punct";

export interface Token {
  text: string;
  id?: number;
  bytes?: number[];
  kind: TokenKind;
  /** Visible label in chips (e.g. whitespace symbols). */
  display?: string;
  /** BPE byte token that is not valid standalone UTF-8 (show hex instead of ?). */
  partialUtf8?: boolean;
}

export interface TokenizerRef {
  label: string;
  url: string;
}

export interface TokenizerMeta {
  id: string;
  name: string;
  summary: string;
  complexity: string;
  refs?: TokenizerRef[];
}

export type GranularityTier = "byte" | "char" | "subword" | "word";

export type TokenizerViewMode = "text" | "chips" | "ids";
export type TokenizerColorMode = "boundary" | "kind";

export interface TokenizerExperiment {
  text?: string;
  sampleId?: string;
  algorithmId?: string;
  bpeEncodingId?: BpeEncodingId;
  viewMode?: TokenizerViewMode;
  colorMode?: TokenizerColorMode;
}

/** Card / chart metadata shown before an algorithm module is loaded. */
export interface TokenizerCardMeta {
  id: string;
  /** Latin display name, e.g. "BPE". */
  name: string;
  /** Short Chinese descriptor, e.g. "字节对编码". */
  label: string;
  family: "字节级" | "字符级" | "子词" | "词级";
  tier: GranularityTier;
  /** One-line core idea shown in headers and quick summaries. */
  tagline: string;
  /** Representative models / usage. */
  models: string;
  /** Vocabulary size label. */
  vocab: string;
  /** Inference complexity (plain text). */
  complexity: string;
  /** Requires downloading an external vocabulary before first use. */
  needsVocab?: boolean;
}

export interface VocabLoadProgress {
  /** 0–100 */
  progress: number;
  message: string;
}

export interface TokenizerInitOptions {
  bpeEncodingId?: BpeEncodingId;
  onVocabProgress?: (progress: VocabLoadProgress) => void;
}

export interface TokenizerModule {
  meta: TokenizerMeta;
  tokenize: (text: string) => Promise<Token[]> | Token[];
  init?: (options?: TokenizerInitOptions) => Promise<void>;
  Explanation: object;
}

/** Algorithms that fetch or import an external vocabulary before tokenizing. */
export const VOCAB_TOKENIZER_IDS = ["bpe", "wordpiece"] as const;
export type VocabTokenizerId = (typeof VOCAB_TOKENIZER_IDS)[number];

export type BpeEncodingId = "cl100k_base" | "o200k_base";
