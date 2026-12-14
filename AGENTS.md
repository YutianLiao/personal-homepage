# Repository Operating Rules (`personal-homepage`)

VitePress 1.6 + Vue 3 academic personal homepage for Yutian Liao.

## Single Sources of Truth (Never Edit Generated Mirrors)

| Content Area | Source of Truth (Edit Here) | Generated Mirror (Do NOT Edit) |
| --- | --- | --- |
| Learning modules | `learning/<module>/` + `docs/.vitepress/learning-modules.json` | `docs/hello-agent/`, `docs/my-notes/`, `learning-sidebars.json`, `learning-manifests.json` |
| Knowledge Planet data | `data/knowledge-planet.json` (via `npm run kp:*`) | `docs/public/data/knowledge-planet.json` |
| Gallery nav & overviews | `docs/.vitepress/gallery-sections.ts` + `docs/public/gallery/` | — |
| Aside scientist sketches | `docs/.vitepress/doc-aside-scientists.json` | — |
| Interactive demos | `docs/.vitepress/theme/components/demos/` + `knowledge-planet/` | — |

`npm run dev` runs a Vite plugin (`learningDevSyncPlugin`) that live-syncs `learning/` and `data/knowledge-planet.json` on save and marks generated module files read-only locally.

## Hard Architectural Invariants

1. **Public VitePress API only**: Import exclusively from `"vitepress"` and `"vitepress/theme-without-fonts"`. Never import `vitepress/dist/client/*` or `vitepress/theme` (which bundles 652 KB of unused Inter fonts).
2. **Base-path safety**: Every programmatic internal link or asset path in Vue components must wrap root-relative paths with `withBase(...)` so `/personal-homepage/` GitHub Pages deploys never break.
3. **Zero runtime math / Mermaid bloat**:
   - Markdown LaTeX is compiled at build time by `docs/.vitepress/markdown/katexPlugin.ts` (woff2-only fonts via `katexWoff2OnlyPlugin`).
   - Mermaid flowcharts compile at build time to themed SVG via `docs/.vitepress/markdown/mermaidSvg.ts`.
   - Knowledge Planet sidebar formulas compile at build time via `virtual:kp-formulas`. Do not import `katex` or `mermaid` in client Vue components.
4. **Asset hygiene**:
   - Never place `README.md` files inside `docs/public/` (VitePress copies `docs/public/` verbatim into `dist/`).
   - Keep images compressed WebP with explicit `width` / `height` attributes.
5. **Single-layer async demos**: Register heavy interactive apps directly in `docs/.vitepress/theme/index.ts` via `createAsyncDemo(...)`; keep demo CSS scoped inside each async bundle.
6. **Writing & punctuation**: Follow `WRITING_CONVENTIONS.md` (ASCII punctuation on English pages/archives; standard full-width CJK punctuation in Chinese prose).

## Verification Gate (Mandatory Before Finishing)

```bash
npm run check      # prebuild -> vue-tsc --noEmit -> node --test -> verify-site.mjs
npm run build      # production build + sitemap
npm run test:dist  # dist bundle budget, hygiene, SSR & math/SVG smoke tests
```

## Documentation Map

- `ARCHITECTURE.md` — Directory layout, module registration, build pipeline, commands
- `DESIGN.md` — Visual tokens, self-hosted variable typography, layered responsive rules
- `WRITING_CONVENTIONS.md` — Language-stratified punctuation & link rules
- `PAGE_CHECKLIST.md` — Active visual QA items & Git review cursor
- Component guides: `docs/.vitepress/theme/components/demos/README.md`, `docs/.vitepress/theme/components/knowledge-planet/README.md`
