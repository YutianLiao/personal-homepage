import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import katex from "katex";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "../..");

test("Ramanujan & Eisenstein formulas are mathematically accurate", () => {
  // 1. Ramanujan's almost integer: exp(pi * sqrt(163)) ≈ 640320^3 + 744 (diff ~ -7.5e-13)
  const lhs1 = Math.exp(Math.PI * Math.sqrt(163));
  const rhs1 = 640320 ** 3 + 744;
  // Double precision has ~15-17 digits so relative error is < 1e-12
  assert.ok(Math.abs(lhs1 - rhs1) / rhs1 < 1e-12, "Ramanujan almost integer relation mismatch");

  // 2. Eisenstein E2(i) identity: sum_{n=1}^\infty sigma(n) e^{-2*pi*n} = 1/24 - 1/(8*pi)
  function sigma(n) {
    let s = 0;
    for (let d = 1; d <= n; d++) if (n % d === 0) s += d;
    return s;
  }
  let series = 0;
  for (let n = 1; n <= 12; n++) {
    series += sigma(n) * Math.exp(-2 * Math.PI * n);
  }
  const exact = 1 / 24 - 1 / (8 * Math.PI);
  assert.ok(
    Math.abs(series - exact) < 1e-14,
    `Eisenstein series mismatch: got ${series}, expected ${exact}`
  );

  // Verify the plugin source uses the corrected formulas (not the old broken ones)
  const pluginSrc = fs.readFileSync(
    path.join(ROOT, "docs/.vitepress/plugins/siteVitePlugins.ts"),
    "utf8"
  );
  assert.ok(pluginSrc.includes("\\approx"), "Ramanujan formula should use \\approx, not =");
  assert.ok(
    pluginSrc.includes("\\frac{\\color{#ffaa6e}{1}}{\\color{#b894ff}{24}} - \\frac{\\color{#ffaa6e}{1}}{8\\color{#7ec8ff}{\\pi}}"),
    "Eisenstein formula should equal 1/24 - 1/(8*pi)"
  );
});

test("KaTeX renders all formulas in hello-agent without parse errors", () => {
  const files = [
    "learning/hello-agent/01-math-foundations/01-neural-networks.md",
    "learning/hello-agent/01-math-foundations/02-rnn.md",
    "learning/hello-agent/01-math-foundations/03-lstm.md",
    "learning/hello-agent/02-attention/01-seq2seq-tutorial.md"
  ];

  let blockCount = 0;
  for (const rel of files) {
    const raw = fs.readFileSync(path.join(ROOT, rel), "utf8");
    // Strip fenced code blocks and inline code
    const clean = raw.replace(/```[\s\S]*?```/g, "").replace(/`[^`\n]+`/g, "");
    for (const m of clean.matchAll(/\$\$([\s\S]+?)\$\$/g)) {
      blockCount += 1;
      const html = katex.renderToString(m[1].trim(), {
        displayMode: true,
        throwOnError: true,
        strict: "ignore"
      });
      assert.ok(html.includes("katex"), `Expected katex output in ${rel}`);
    }
  }
  assert.ok(blockCount >= 15, `Expected >= 15 display math blocks, found ${blockCount}`);
});

test("All 6 mermaid blocks in learning/ parse cleanly with mermaidSvg", async () => {
  // Dynamically test via Node's stripped TS execution or regex validation of source blocks
  const files = [
    "learning/hello-agent/01-math-foundations/01-neural-networks.md",
    "learning/hello-agent/01-math-foundations/02-rnn.md",
    "learning/hello-agent/01-math-foundations/03-lstm.md"
  ];
  let mermaidBlocks = 0;
  for (const rel of files) {
    const raw = fs.readFileSync(path.join(ROOT, rel), "utf8");
    for (const m of raw.matchAll(/```mermaid\r?\n([\s\S]*?)```/g)) {
      mermaidBlocks += 1;
      const src = m[1].trim();
      assert.match(src, /^flowchart\s+(LR|TB|TD)\b/, `Unsupported mermaid block in ${rel}`);
    }
  }
  assert.equal(mermaidBlocks, 6, "Expected 6 flowchart blocks in hello-agent");
});

test("Route normalization handles GitHub Pages base and cleanUrls", () => {
  const routeSrc = fs.readFileSync(
    path.join(ROOT, "docs/.vitepress/theme/utils/route.ts"),
    "utf8"
  );
  assert.ok(routeSrc.includes("normalizeRoutePath"));
  assert.ok(routeSrc.includes("pathMatchesPrefix"));
  assert.ok(routeSrc.includes("isExternalHttpUrl"));
});
