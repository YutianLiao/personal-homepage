import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import katex from "katex";
import type { Plugin } from "vite";

const KP_FORMULAS_VIRTUAL_ID = "virtual:kp-formulas";
const KP_FORMULAS_RESOLVED_ID = "\0" + KP_FORMULAS_VIRTUAL_ID;

const RAMANUJAN_FORMULAS = [
  {
    tex: String.raw`e^{\color{#7ec8ff}{\pi}\sqrt{\color{#ffaa6e}{163}}} \approx \color{#b894ff}{640320}^{\color{#8ec4ff}{3}} + \color{#ffaa6e}{744}`,
    label: "Ramanujan Almost Integer"
  },
  {
    tex: String.raw`\frac{\color{#ffaa6e}{1}}{\color{#7ec8ff}{\pi}} = \frac{2\sqrt{2}}{9801} \sum_{n=0}^{\color{#b894ff}{\infty}} \frac{(\color{#7ec8ff}{4n})!\,(1103 + 26390n)}{(n!)^4 \, 396^{4n}}`,
    label: "Ramanujan 1/π Series"
  },
  {
    tex: String.raw`\sum_{n=\color{#ffaa6e}{1}}^{\color{#b894ff}{\infty}} \color{#7ec8ff}{\sigma(n)}\, e^{-2\color{#7ec8ff}{\pi} n} = \frac{\color{#ffaa6e}{1}}{\color{#b894ff}{24}} - \frac{\color{#ffaa6e}{1}}{8\color{#7ec8ff}{\pi}}`,
    label: "Eisenstein E₂(i)"
  }
];

/**
 * Strip legacy .woff and .ttf font fallbacks from KaTeX CSS so Vite only emits
 * the 20 compact .woff2 fonts (~296 KB) instead of 59 font files (~1.05 MB),
 * and switch font-display to swap so math never blocks paint.
 */
export function katexWoff2OnlyPlugin(): Plugin {
  return {
    name: "site-katex-woff2-only",
    enforce: "pre",
    transform(code, id) {
      const cleanId = id.split("?")[0];
      if (!cleanId.endsWith("katex/dist/katex.min.css")) return null;
      const stripped = code
        .replace(/font-display:block/g, "font-display:swap")
        .replace(/,url\(fonts\/[^)]+\.woff\)\s*format\("woff"\)/g, "")
        .replace(/,url\(fonts\/[^)]+\.ttf\)\s*format\("truetype"\)/g, "");
      return { code: stripped, map: null };
    }
  };
}

/**
 * Pre-render Knowledge Planet sidebar formulas at build/dev time with KaTeX so
 * the client bundle ships zero KaTeX runtime JS.
 */
export function kpFormulasVirtualPlugin(): Plugin {
  return {
    name: "site-kp-formulas-virtual",
    resolveId(id) {
      if (id === KP_FORMULAS_VIRTUAL_ID) return KP_FORMULAS_RESOLVED_ID;
      return null;
    },
    load(id) {
      if (id !== KP_FORMULAS_RESOLVED_ID) return null;
      const rendered = RAMANUJAN_FORMULAS.map((f) => ({
        label: f.label,
        html: katex.renderToString(f.tex, {
          throwOnError: false,
          displayMode: true,
          output: "htmlAndMathml"
        })
      }));
      return `export const KP_FORMULAS = ${JSON.stringify(rendered)};\n`;
    }
  };
}

/**
 * Live dev-server sync for `learning/` -> `docs/{module}/` and
 * `data/knowledge-planet.json` -> `docs/public/data/knowledge-planet.json`,
 * restoring true HMR when editing source content outside `docs/`.
 */
export function learningDevSyncPlugin(projectRoot: string): Plugin {
  return {
    name: "site-learning-dev-sync",
    apply: "serve",
    configureServer(server) {
      const learningDir = path.join(projectRoot, "learning");
      const kpDataFile = path.join(projectRoot, "data", "knowledge-planet.json");
      const buildLearningScript = path.join(projectRoot, "scripts", "build-learning-modules.mjs");
      const syncKpScript = path.join(projectRoot, "scripts", "knowledge-planet.mjs");

      const watchers: fs.FSWatcher[] = [];
      let learningTimer: ReturnType<typeof setTimeout> | null = null;
      let kpTimer: ReturnType<typeof setTimeout> | null = null;

      function triggerLearningSync() {
        if (learningTimer) clearTimeout(learningTimer);
        learningTimer = setTimeout(() => {
          learningTimer = null;
          execFile(process.execPath, [buildLearningScript], { cwd: projectRoot }, (err, _out, stderr) => {
            if (err) {
              server.config.logger.error(`[learning-sync] ${stderr || err.message}`);
            } else {
              server.config.logger.info("[learning-sync] synced learning/ -> docs/");
            }
          });
        }, 120);
      }

      function triggerKpSync() {
        if (kpTimer) clearTimeout(kpTimer);
        kpTimer = setTimeout(() => {
          kpTimer = null;
          execFile(process.execPath, [syncKpScript, "sync"], { cwd: projectRoot }, (err, _out, stderr) => {
            if (err) {
              server.config.logger.error(`[kp-sync] ${stderr || err.message}`);
            } else {
              server.config.logger.info("[kp-sync] synced data/knowledge-planet.json");
            }
          });
        }, 120);
      }

      try {
        if (fs.existsSync(learningDir)) {
          watchers.push(
            fs.watch(learningDir, { recursive: true }, (_event, filename) => {
              if (!filename || filename.endsWith(".DS_Store")) return;
              triggerLearningSync();
            })
          );
        }
        if (fs.existsSync(kpDataFile)) {
          watchers.push(fs.watch(kpDataFile, () => triggerKpSync()));
        }
      } catch {
        // Fallback silently on platforms without recursive fs.watch
      }

      server.httpServer?.once("close", () => {
        if (learningTimer) clearTimeout(learningTimer);
        if (kpTimer) clearTimeout(kpTimer);
        for (const w of watchers) w.close();
      });
    }
  };
}
