import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, "../../docs/.vitepress/dist");

const REQUIRE_DIST = process.env.REQUIRE_DIST === "1";

test("dist/ passes bundle & hygiene budgets", { skip: !REQUIRE_DIST && !fs.existsSync(DIST) }, () => {
  assert.ok(fs.existsSync(DIST), "dist/ directory must exist (run npm run build first)");

  const indexHtml = fs.readFileSync(path.join(DIST, "index.html"), "utf8");

  // 1. SEO, favicon & metadata
  assert.ok(fs.existsSync(path.join(DIST, "favicon.svg")), "favicon.svg missing");
  assert.ok(fs.existsSync(path.join(DIST, "sitemap.xml")), "sitemap.xml missing");
  assert.ok(indexHtml.includes('rel="canonical"'), "canonical link missing");
  assert.ok(indexHtml.includes('property="og:title"'), "og:title missing");

  // 2. Zero Mermaid / KaTeX runtime JS bloat & zero unused Inter fonts
  const assetsDir = path.join(DIST, "assets");
  const chunksDir = path.join(assetsDir, "chunks");
  const assets = fs.readdirSync(assetsDir);
  const chunks = fs.existsSync(chunksDir) ? fs.readdirSync(chunksDir) : [];

  assert.equal(
    assets.filter((f) => f.startsWith("inter-")).length,
    0,
    "Unused Inter fonts should not be bundled"
  );
  assert.equal(
    chunks.filter((f) => /mermaid|cytoscape|katex/i.test(f)).length,
    0,
    "No mermaid/cytoscape/katex JS chunks should be emitted"
  );

  // KaTeX fonts stripped to woff2-only (no .ttf or .woff)
  const katexFonts = assets.filter((f) => f.startsWith("KaTeX_"));
  assert.ok(katexFonts.length > 0 && katexFonts.length <= 22, `Expected ~19-20 woff2 KaTeX fonts, got ${katexFonts.length}`);
  assert.equal(
    katexFonts.filter((f) => /\.(ttf|woff)$/.test(f)).length,
    0,
    "Legacy .ttf/.woff KaTeX fonts should be stripped"
  );

  // 3. Home HTML link hygiene & no duplicate Features DOM
  const modulePreloads = indexHtml.match(/<link rel="modulepreload"/g) ?? [];
  assert.ok(modulePreloads.length <= 6, `Too many modulepreloads on home: ${modulePreloads.length}`);
  const areasMatches = indexHtml.match(/Areas of Interest/g) ?? [];
  assert.equal(areasMatches.length, 1, "Home features should render once, not duplicated");

  // 4. SSR NavMissionVerse (no Teleport missing content) & properly rendered Home Timeline (no escaped HTML code block)
  assert.ok(indexHtml.includes("nav-mission-verse"), "NavMissionVerse should SSR directly in index.html");
  assert.ok(indexHtml.includes("rainbow.webp"), "Home should use optimized rainbow.webp");
  assert.ok(indexHtml.includes('class="home-timeline-list"'), "Home Timeline should render as HTML <ol>, not escaped code");
  assert.ok(!indexHtml.includes("&lt;div class=&quot;home-timeline-frame"), "Home Timeline must not be escaped as indented code");

  // 5. Compile-time Mermaid SVG & KaTeX HTML+MathML in Learning pages
  const nnHtml = fs.readFileSync(
    path.join(DIST, "hello-agent/01-math-foundations/01-neural-networks.html"),
    "utf8"
  );
  const rnnHtml = fs.readFileSync(
    path.join(DIST, "hello-agent/01-math-foundations/02-rnn.html"),
    "utf8"
  );
  const lstmHtml = fs.readFileSync(
    path.join(DIST, "hello-agent/01-math-foundations/03-lstm.html"),
    "utf8"
  );
  const seqHtml = fs.readFileSync(
    path.join(DIST, "hello-agent/02-attention/01-seq2seq-tutorial.html"),
    "utf8"
  );

  assert.equal((nnHtml.match(/class="mermaid-svg-figure"/g) ?? []).length, 3);
  assert.equal((rnnHtml.match(/class="mermaid-svg-figure"/g) ?? []).length, 1);
  assert.equal((lstmHtml.match(/class="mermaid-svg-figure"/g) ?? []).length, 2);
  assert.ok(seqHtml.includes('class="katex"'), "Seq2Seq should contain compile-time KaTeX markup");
  assert.ok(!seqHtml.includes("<mjx-container"), "Legacy MathJax markup should be gone");

  // 6. Zero leaked dev README.md in dist/
  function findMd(dir, out = []) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) findMd(full, out);
      else if (e.isFile() && e.name.endsWith(".md")) out.push(full);
    }
    return out;
  }
  assert.deepEqual(findMd(DIST), [], "No .md files should leak into dist/");
});
