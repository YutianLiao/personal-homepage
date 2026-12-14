import katex from "katex";
import type MarkdownIt from "markdown-it";

function isValidDelim(state: { src: string; posMax: number }, pos: number) {
  const prevChar = pos > 0 ? state.src.charCodeAt(pos - 1) : -1;
  const nextChar = pos + 1 <= state.posMax ? state.src.charCodeAt(pos + 1) : -1;
  let canOpen = true;
  let canClose = true;

  // Opening delimiter cannot be followed by whitespace; closing cannot be preceded by whitespace
  // nor followed by a digit (avoids matching currency like $5 and $10).
  if (
    prevChar === 0x20 ||
    prevChar === 0x09 ||
    (nextChar >= 0x30 && nextChar <= 0x39)
  ) {
    canClose = false;
  }
  if (nextChar === 0x20 || nextChar === 0x09) {
    canOpen = false;
  }
  return { canOpen, canClose };
}

function renderLatex(tex: string, displayMode: boolean): string {
  const html = katex.renderToString(tex.trim(), {
    displayMode,
    throwOnError: false,
    strict: "ignore",
    output: "htmlAndMathml"
  });
  return displayMode
    ? `<div class="vp-math-block" v-pre>${html}</div>\n`
    : `<span class="vp-math-inline" v-pre>${html}</span>`;
}

export function katexMarkdownPlugin(md: MarkdownIt) {
  md.inline.ruler.after("escape", "math_inline", (state, silent) => {
    if (state.src[state.pos] !== "$") return false;
    // Ignore double dollar here (handled by block or inline display math below)
    if (state.src[state.pos + 1] === "$") return false;

    const startDelim = isValidDelim(state, state.pos);
    if (!startDelim.canOpen) {
      if (!silent) state.pending += "$";
      state.pos += 1;
      return true;
    }

    const start = state.pos + 1;
    let match = start;
    while ((match = state.src.indexOf("$", match)) !== -1) {
      // Skip escaped \$
      let pos = match - 1;
      while (pos >= start && state.src[pos] === "\\") pos -= 1;
      if ((match - pos) % 2 === 1) break;
      match += 1;
    }

    if (match === -1) {
      if (!silent) state.pending += "$";
      state.pos = start;
      return true;
    }

    if (match - start === 0) {
      if (!silent) state.pending += "$$";
      state.pos = start + 1;
      return true;
    }

    const endDelim = isValidDelim(state, match);
    if (!endDelim.canClose) {
      if (!silent) state.pending += "$";
      state.pos = start;
      return true;
    }

    const content = state.src.slice(start, match);
    if (content.includes("\n")) return false;

    if (!silent) {
      const token = state.push("math_inline", "math", 0);
      token.markup = "$";
      token.content = content;
    }

    state.pos = match + 1;
    return true;
  });

  md.block.ruler.after(
    "blockquote",
    "math_block",
    (state, startLine, endLine, silent) => {
      let pos = state.bMarks[startLine] + state.tShift[startLine];
      let max = state.eMarks[startLine];

      if (pos + 2 > max) return false;
      if (state.src.slice(pos, pos + 2) !== "$$") return false;

      pos += 2;
      let firstLine = state.src.slice(pos, max);

      if (silent) return true;

      let nextLine = startLine;
      let found = false;
      let lastLine = "";

      if (firstLine.trim().endsWith("$$") && firstLine.trim().length >= 2) {
        firstLine = firstLine.trim().slice(0, -2);
        found = true;
      }

      while (!found) {
        nextLine += 1;
        if (nextLine >= endLine) break;

        pos = state.bMarks[nextLine] + state.tShift[nextLine];
        max = state.eMarks[nextLine];

        if (pos < max && state.tShift[nextLine] < state.blkIndent) {
          break;
        }

        const line = state.src.slice(pos, max);
        if (line.trim().endsWith("$$")) {
          const lastPos = line.lastIndexOf("$$");
          lastLine = line.slice(0, lastPos);
          found = true;
        }
      }

      state.line = nextLine + 1;

      const token = state.push("math_block", "math", 0);
      token.block = true;
      token.markup = "$$";
      token.map = [startLine, state.line];
      token.content =
        (firstLine && firstLine.trim() ? `${firstLine}\n` : "") +
        state.getLines(startLine + 1, nextLine, state.tShift[startLine], true) +
        (lastLine && lastLine.trim() ? lastLine : "");

      return true;
    },
    { alt: ["paragraph", "reference", "blockquote", "list"] }
  );

  md.renderer.rules.math_inline = (tokens, idx) =>
    renderLatex(tokens[idx].content, false);
  md.renderer.rules.math_block = (tokens, idx) =>
    renderLatex(tokens[idx].content, true);
}
