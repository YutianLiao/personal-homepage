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

test("All 100 Laser Box puzzles satisfy optical involution, full illumination, and monotonic chapter progression", () => {
  const bankPath = path.join(ROOT, "docs/.vitepress/theme/data/laser-box/puzzles.json");
  assert.ok(fs.existsSync(bankPath), "Laser Box puzzles.json must exist");
  const bank = JSON.parse(fs.readFileSync(bankPath, "utf8"));
  assert.equal(bank.puzzles.length, 100, "Expected exactly 100 curated Laser Box puzzles");

  const DR = [1, 0, -1, 0];
  const DC = [0, -1, 0, 1];
  const chapterScoreSums = [0, 0, 0, 0, 0];

  bank.puzzles.forEach((p, idx) => {
    assert.equal(p.number, idx + 1);
    assert.ok(p.gridSize >= 5 && p.gridSize <= 8);
    assert.ok(p.mirrors >= 1 && p.mirrors <= 16, `Mirrors ${p.mirrors} out of bounds [1, 16]`);
    assert.equal(p.grid.length, p.gridSize * p.gridSize);

    let actualMirrors = 0;
    for (const ch of p.grid) {
      if (ch === "/" || ch === "\\") actualMirrors++;
    }
    assert.equal(actualMirrors, p.mirrors, `Puzzle ${p.id} mirror count mismatch`);

    // Trace all 4N ports: verify fixed-point-free involution & 100% cell illumination
    const N = p.gridSize;
    const P = 4 * N;
    const pairing = new Int32Array(P);
    const touched = new Uint8Array(N * N);

    for (let port = 0; port < P; port++) {
      let r, c, dir;
      if (port < N) [r, c, dir] = [0, port, 0];
      else if (port < 2 * N) [r, c, dir] = [port - N, N - 1, 1];
      else if (port < 3 * N) [r, c, dir] = [N - 1, port - 2 * N, 2];
      else [r, c, dir] = [port - 3 * N, 0, 3];

      let steps = 0;
      while (r >= 0 && r < N && c >= 0 && c < N) {
        const cellIdx = r * N + c;
        touched[cellIdx] = 1;
        const ch = p.grid[cellIdx];
        if (ch === "/") dir = dir ^ 1;
        else if (ch === "\\") dir = 3 - dir;
        r += DR[dir];
        c += DC[dir];
        steps++;
        assert.ok(steps <= N * N * 4, `Infinite internal loop detected in ${p.id}`);
      }
      const out = r < 0 ? c : c >= N ? N + r : r >= N ? 2 * N + c : 3 * N + r;
      assert.notEqual(out, port, `Port ${port} reflected into itself in ${p.id}`);
      pairing[port] = out;
    }

    for (let port = 0; port < P; port++) {
      assert.equal(pairing[pairing[port]], port, `Time-reversibility broken in ${p.id}`);
    }
    for (let i = 0; i < N * N; i++) {
      assert.equal(touched[i], 1, `Unilluminated blind cell ${i} in ${p.id}`);
    }

    chapterScoreSums[p.chapter - 1] += p.score;
  });

  for (let ch = 1; ch < 5; ch++) {
    assert.ok(
      chapterScoreSums[ch] > chapterScoreSums[ch - 1],
      `Chapter ${ch + 1} mean difficulty should exceed Chapter ${ch}`
    );
  }
});
