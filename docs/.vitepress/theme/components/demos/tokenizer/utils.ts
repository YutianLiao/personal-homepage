import type { Token, TokenKind } from "./types";

const KIND_ORDER: TokenKind[] = ["word", "subword", "char", "byte", "space", "punct", "special"];

export const TOKEN_KIND_LABELS: Record<TokenKind, string> = {
  word: "词",
  subword: "子词",
  char: "字符",
  byte: "字节",
  space: "空白",
  punct: "标点",
  special: "特殊 / 未知"
};

function visWhitespace(text: string): string | undefined {
  if (text === " ") return "␣";
  if (text === "\n") return "↵";
  if (text === "\t") return "⇥";
  return undefined;
}

/** True when bytes form a complete, valid UTF-8 codepoint sequence. */
export function isValidUtf8(bytes: number[] | Uint8Array): boolean {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (arr.length === 0) return false;
  try {
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(arr);
    const re = new TextEncoder().encode(decoded);
    return re.length === arr.length && re.every((b, i) => b === arr[i]);
  } catch {
    return false;
  }
}

function hexDisplay(bytes: number[]): { text: string; display: string; partialUtf8: boolean } {
  const hex = bytes.map((b) => b.toString(16).padStart(2, "0")).join(" ");
  return { text: "", display: hex, partialUtf8: true };
}

/** Decode bytes for display; fall back to hex when not valid standalone UTF-8. */
export function formatFromBytes(bytes: number[]): {
  text: string;
  display: string;
  partialUtf8: boolean;
} {
  if (bytes.length === 0) {
    return { text: "", display: "∅", partialUtf8: true };
  }

  if (isValidUtf8(bytes)) {
    const decoded = new TextDecoder("utf-8").decode(new Uint8Array(bytes));
    const vis = visWhitespace(decoded);
    return { text: decoded, display: vis ?? decoded, partialUtf8: false };
  }

  return hexDisplay(bytes);
}

export function tokenDisplay(token: Token): string {
  if (token.display) return token.display;
  if (token.partialUtf8 && token.bytes?.length) {
    return token.bytes.map((b) => b.toString(16).padStart(2, "0")).join(" ");
  }
  if (token.text === " ") return "␣";
  if (token.text === "\n") return "↵";
  if (token.text === "\t") return "⇥";
  return token.text;
}

export function bytesLabel(bytes?: number[]): string {
  if (!bytes?.length) return "—";
  return bytes.map((b) => b.toString(16).padStart(2, "0")).join(" ");
}

export function kindColorIndex(kind: TokenKind): number {
  const idx = KIND_ORDER.indexOf(kind);
  return idx >= 0 ? idx : 0;
}

export function countCjkChars(text: string): number {
  return [...text].filter((ch) => /\p{Script=Han}/u.test(ch)).length;
}

export function countLatinLetters(text: string): number {
  const m = text.match(/[a-zA-Z]/g);
  return m ? m.length : 0;
}

const utf8 = new TextEncoder();

export function utf8Length(text: string): number {
  return utf8.encode(text).length;
}

/** UTF-8 bytes of a token (falls back to encoding its surface text). */
export function tokenBytesOf(token: Token): number[] {
  if (token.bytes?.length) return token.bytes;
  const surface = token.text.startsWith("##") ? token.text.slice(2) : token.text;
  return Array.from(utf8.encode(surface));
}

/** Inspector-friendly label: every whitespace char becomes a visible glyph. */
export function visibleText(token: Token): string {
  if (token.partialUtf8) return tokenDisplay(token);
  const raw = token.text || tokenDisplay(token);
  return raw.replace(/ /g, "␣").replace(/\n/g, "↵").replace(/\t/g, "⇥");
}

export interface SampleText {
  id: string;
  label: string;
  hint: string;
  text: string;
}

export const SAMPLES: SampleText[] = [
  {
    id: "mixed",
    label: "中英混排",
    hint: "观察中英文与子词词表的压缩差异",
    text: "大语言模型通过 Subword 分词（如 BPE、WordPiece）在词表大小与序列长度之间取得平衡：Transformer 架构让上下文建模真正可扩展。"
  },
  {
    id: "speech",
    label: "英文演讲",
    hint: "观察前导空格、连字符与标点粘连",
    text: "I have a dream that one day... the sons of former slaves and the sons of former slave-owners will be able to sit down together at the table of brotherhood."
  },
  {
    id: "code",
    label: "Python 代码",
    hint: "观察缩进空格与代码符号如何占满 token",
    text: "def softmax(logits: list[float]) -> list[float]:\n    m = max(logits)\n    exps = [math.exp(x - m) for x in logits]\n    return [e / sum(exps) for e in exps]"
  },
  {
    id: "unicode",
    label: "公式与 Emoji",
    hint: "观察多字节 UTF-8、代理对与 [UNK] 回退",
    text: "Euler's identity e^(iπ) + 1 = 0 links five constants; UTF-8 encodes 数学 & 🚀 across multi-byte sequences."
  },
  {
    id: "numbers",
    label: "数字与算术",
    hint: "观察长数字为何被不规则切分",
    text: "2026 年共有 365 天；123456789 + 987654321 = 1111111110，观察大语言模型如何切分多位数。"
  }
];

