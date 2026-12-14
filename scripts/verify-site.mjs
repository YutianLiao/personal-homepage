#!/usr/bin/env node
/**
 * Site consistency & asset/link verification gate (`npm run check`).
 * Run after `npm run prebuild` so generated learning modules and synced JSON exist.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DOCS_DIR = path.join(ROOT, "docs");
const PUBLIC_DIR = path.join(DOCS_DIR, "public");

const errors = [];

function fail(msg) {
  errors.push(msg);
}

function readJson(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    fail(`Missing JSON file: ${relPath}`);
    return null;
  }
  return JSON.parse(fs.readFileSync(full, "utf8"));
}

function collectMarkdownFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".vitepress" || entry.name === "public") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectMarkdownFiles(full, out);
    } else if (entry.isFile() && entry.name.endsWith(".md")) {
      out.push(full);
    }
  }
  return out;
}

function routeResolvable(routePath) {
  const clean = routePath.split("#")[0].split("?")[0];
  if (!clean || clean === "/") {
    return fs.existsSync(path.join(DOCS_DIR, "index.md"));
  }
  const rel = clean.replace(/^\/+/, "");
  if (fs.existsSync(path.join(PUBLIC_DIR, rel))) return true;
  if (rel.endsWith("/")) {
    return fs.existsSync(path.join(DOCS_DIR, rel, "index.md"));
  }
  if (rel.endsWith(".md")) {
    return fs.existsSync(path.join(DOCS_DIR, rel));
  }
  return (
    fs.existsSync(path.join(DOCS_DIR, `${rel}.md`)) ||
    fs.existsSync(path.join(DOCS_DIR, rel, "index.md"))
  );
}

// 1. Learning modules registry vs filesystem & generated output
const learningConfig = readJson("docs/.vitepress/learning-modules.json");
const gallerySrc = fs.readFileSync(
  path.join(DOCS_DIR, ".vitepress/gallery-sections.ts"),
  "utf8"
);

if (learningConfig?.modules) {
  for (const mod of learningConfig.modules) {
    const srcDir = path.join(ROOT, mod.sourceDir);
    const genIndex = path.join(DOCS_DIR, mod.id, "index.md");
    if (!fs.existsSync(srcDir)) {
      fail(`Learning module "${mod.id}" sourceDir missing: ${mod.sourceDir}`);
    }
    if (!fs.existsSync(genIndex)) {
      fail(`Learning module "${mod.id}" generated index missing: docs/${mod.id}/index.md`);
    }
    if (!gallerySrc.includes(`link: "${mod.route}"`)) {
      fail(
        `Learning module "${mod.id}" (${mod.route}) is not listed in docs/.vitepress/gallery-sections.ts`
      );
    }
  }
}

// 2. Gallery covers & item routes
const coverMatches = [...gallerySrc.matchAll(/cover:\s*"([^"]+)"/g)];
for (const [, cover] of coverMatches) {
  const full = path.join(PUBLIC_DIR, cover.replace(/^\/+/, ""));
  if (!fs.existsSync(full)) {
    fail(`Gallery cover image missing: docs/public${cover}`);
  }
}

const linkMatches = [...gallerySrc.matchAll(/link:\s*"([^"]+)"/g)];
for (const [, link] of linkMatches) {
  if (!routeResolvable(link)) {
    fail(`Gallery link does not resolve to a page: ${link}`);
  }
}

// 3. Doc aside scientists portraits & keys
const scientistsConfig = readJson("docs/.vitepress/doc-aside-scientists.json");
if (scientistsConfig) {
  const { scientists = {}, sections = [] } = scientistsConfig;
  for (const [id, entry] of Object.entries(scientists)) {
    const imgPath = path.join(PUBLIC_DIR, String(entry.image || "").replace(/^\/+/, ""));
    if (!fs.existsSync(imgPath)) {
      fail(`Scientist "${id}" portrait missing: docs/public${entry.image}`);
    }
  }
  for (const sec of sections) {
    if (!scientists[sec.scientist]) {
      fail(
        `doc-aside-scientists.json prefix "${sec.prefix}" references unknown scientist "${sec.scientist}"`
      );
    }
  }
}

// 4. Knowledge Planet source vs public mirror + internal point links
const kpSource = readJson("data/knowledge-planet.json");
const kpPublic = readJson("docs/public/data/knowledge-planet.json");
if (kpSource && kpPublic) {
  if (JSON.stringify(kpSource) !== JSON.stringify(kpPublic)) {
    fail("docs/public/data/knowledge-planet.json is out of sync with data/knowledge-planet.json");
  }
  for (const topic of kpSource.topics ?? []) {
    for (const sub of topic.subtopics ?? []) {
      for (const pt of sub.points ?? []) {
        if (typeof pt.url === "string" && pt.url.startsWith("/") && !routeResolvable(pt.url)) {
          fail(`Knowledge Planet point "${pt.id}" has broken internal url: ${pt.url}`);
        }
        for (const link of pt.links ?? []) {
          if (typeof link.url === "string" && link.url.startsWith("/") && !routeResolvable(link.url)) {
            fail(`Knowledge Planet point "${pt.id}" has broken internal link: ${link.url}`);
          }
        }
      }
    }
  }
}

// 5. Internal Markdown links across docs/**/*.md
const mdFiles = collectMarkdownFiles(DOCS_DIR);
for (const mdFile of mdFiles) {
  const relMd = path.relative(ROOT, mdFile);
  const raw = fs.readFileSync(mdFile, "utf8");
  // Strip fenced code blocks and inline code spans before scanning Markdown links
  const stripped = raw
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`\n]+`/g, "");

  // Check frontmatter scientist key if present
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (fmMatch && scientistsConfig?.scientists) {
    const sciMatch = fmMatch[1].match(/^scientist:\s*["']?([a-z0-9_-]+)["']?\s*$/m);
    if (sciMatch && !scientistsConfig.scientists[sciMatch[1]]) {
      fail(`${relMd}: frontmatter scientist "${sciMatch[1]}" not in doc-aside-scientists.json`);
    }
  }

  for (const match of stripped.matchAll(/!?\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
    const target = match[1].trim();
    if (
      !target ||
      target.startsWith("#") ||
      /^(https?:|mailto:|tel:|data:)/i.test(target)
    ) {
      continue;
    }
    const cleanTarget = target.split("#")[0].split("?")[0];
    if (!cleanTarget) continue;

    if (cleanTarget.startsWith("/")) {
      if (!routeResolvable(cleanTarget)) {
        fail(`${relMd}: broken root-relative link "${target}"`);
      }
    } else {
      const resolvedDir = path.dirname(mdFile);
      const candidate = path.resolve(resolvedDir, cleanTarget);
      const ok =
        fs.existsSync(candidate) ||
        fs.existsSync(`${candidate}.md`) ||
        fs.existsSync(path.join(candidate, "index.md"));
      if (!ok) {
        fail(`${relMd}: broken relative link "${target}"`);
      }
    }
  }
}

// 6. Ensure no dev README.md files leak into docs/public/ (which VitePress copies verbatim to dist/)
function checkPublicReadmes(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      checkPublicReadmes(full);
    } else if (entry.isFile() && /^readme\.md$/i.test(entry.name)) {
      fail(`Dev README inside docs/public/ will leak into production dist: ${path.relative(ROOT, full)}`);
    }
  }
}
checkPublicReadmes(PUBLIC_DIR);

// 7. Enforce public VitePress API boundary in theme code (no vitepress/dist/client/* imports)
function checkNoPrivateImports(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      checkNoPrivateImports(full);
    } else if (entry.isFile() && /\.(ts|tsx|js|mjs|vue)$/.test(entry.name)) {
      const content = fs.readFileSync(full, "utf8");
      if (content.includes("vitepress/dist/client")) {
        fail(`Private VitePress import found in ${path.relative(ROOT, full)}`);
      }
    }
  }
}
checkNoPrivateImports(path.join(DOCS_DIR, ".vitepress/theme"));

if (errors.length > 0) {
  console.error(`\n[verify-site] Found ${errors.length} issue(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `[verify-site] OK — verified ${mdFiles.length} Markdown pages, learning modules, gallery covers, scientist portraits, and internal links.`
);
