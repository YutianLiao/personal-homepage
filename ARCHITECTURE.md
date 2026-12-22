# Architecture (`personal-homepage`)

VitePress 1.6 + Vue 3 个人学术主页。入门见 [`README.md`](README.md)，顶层约束见 [`AGENTS.md`](AGENTS.md)，视觉规范见 [`DESIGN.md`](DESIGN.md)，写作规范见 [`WRITING_CONVENTIONS.md`](WRITING_CONVENTIONS.md)，待目视校对项见 [`PAGE_CHECKLIST.md`](PAGE_CHECKLIST.md)。

## 目录结构

```
personal-homepage/
├── AGENTS.md                        # 顶层 AI / 协作者硬约束入口
├── README.md / ARCHITECTURE.md / DESIGN.md / WRITING_CONVENTIONS.md / PAGE_CHECKLIST.md
├── tsconfig.json                    # 严格 TypeScript 配置（vue-tsc --noEmit）
├── .cursor/
│   ├── rules/*.mdc                  # 按路径自动激活规则
│   └── skills/vitepress-page-ops/   # 页面增删改标准流程
├── learning/                        # 学习模块唯一内容源（dev 态实时监听同步）
│   ├── hello-agent/
│   └── my-notes/
├── data/
│   └── knowledge-planet.json        # Knowledge Planet 唯一数据源（脚本读写）
├── scripts/
│   ├── build-learning-modules.mjs   # learning/ → docs/{id}/（本地只读防误改）
│   ├── knowledge-planet.mjs         # 知识点增删 / Fibonacci 球面坐标维护
│   ├── prepare-sudoku-puzzles.mjs   # 数独题库分片生成
│   ├── prepare-laser-puzzles.mjs    # 激光暗箱 100 关唯一解题库生成
│   ├── verify-site.mjs              # 全站配置 / 内链 / 资产 / 私有引用门禁
│   └── tests/
│       ├── site-plugins.test.mjs    # 数学公式 / KaTeX / Mermaid / 路由单测
│       └── dist-smoke.test.mjs      # dist 产物预算 / SSR / SVG / 卫生冒烟测试
└── docs/
    ├── .vitepress/
    │   ├── config.ts                # 站点配置、构建期插件与 SEO/Sitemap
    │   ├── env.d.ts / virtual.d.ts  # VitePress PageData 与虚拟模块类型声明
    │   ├── markdown/
    │   │   ├── katexPlugin.ts       # 构建期 KaTeX（htmlAndMathml + v-pre）
    │   │   └── mermaidSvg.ts        # 构建期 Mermaid 流程图 → 学术风内联 SVG
    │   ├── plugins/
    │   │   └── siteVitePlugins.ts   # KaTeX woff2 裁剪、virtual:kp-formulas、dev 热同步
    │   ├── learning-modules.json    # 学习模块注册表（单一事实源）
    │   ├── gallery-sections.ts      # 三分区 Gallery 数据与归属判定
    │   ├── doc-aside-scientists.json# 右栏科学家映射（单一事实源）
    │   ├── module-top-navs.ts       # 从 learning-modules + sidebars 动态生成顶栏
    │   ├── transformPageData.ts     # 阅读时间 / Gallery aside / OG & canonical meta
    │   └── theme/
    │       ├── index.ts             # vitepress/theme-without-fonts + 单层异步 Demo 注册
    │       ├── Layout.vue           # 全站统一布局外壳（#nav-bar-title-after / #not-found 等公开插槽；404 见 NotFoundPage.vue）
    │       ├── tokens.css / custom.css
    │       ├── styles/              # fonts / base / nav / doc-layout / gallery / home
    │       ├── components/          # 通用组件 + demos/ + knowledge-planet/
    │       └── utils/route.ts       # 路由归一化与外链判断
    ├── public/                      # 静态资产（禁止放 README.md）
    │   ├── favicon.svg
    │   ├── decorative/              # WebP / SVG 轻量装饰
    │   ├── gallery/                 # 1280px 宽 WebP 页面预览
    │   ├── images/                  # 压缩 WebP 照片
    │   └── data/knowledge-planet.json # 构建同步产物（gitignore）
    ├── hello-agent/ & my-notes/     # 构建同步产物（gitignore，本地只读）
    ├── interest-journey/ / learning/ / collections/ / demos/ / blog/
    └── index.md / cv.md / miscellaneous.md
```

## 核心架构特性

### 1. 零冗余首屏与构建期渲染管线
- **去默认 Inter 字体**：主题继承 `vitepress/theme-without-fonts`，消除 14 个（652 KB）未使用 Inter 字体与无用 preload。
- **自托管可变拉丁字体 + 非阻塞中文增强**：`styles/fonts.css` 自托管 `Source Serif 4 Variable` / `Source Sans 3 Variable`（仅 latin / latin-ext，共 8 个 `.woff2`、~358 KB）；中文 Noto 字体在 `config.ts` 以 `preload + onload` 异步非阻塞加载。
- **构建期 KaTeX + woff2 裁剪**：`markdown/katexPlugin.ts` 在构建期输出 `htmlAndMathml`（包裹 `v-pre` 跳过客户端水合），`katexWoff2OnlyPlugin` 自动剥离 `.woff`/`.ttf` 仅留 19 个 `.woff2`（~250 KB），浏览器仅在含公式页面按需下载。
- **构建期 Mermaid SVG**：`markdown/mermaidSvg.ts` 在构建期将流程图直接编译为使用 `--site-*` token 的语义化内联 SVG，客户端零 Mermaid / Cytoscape / KaTeX JS。
- **单层异步工作台**：`theme/index.ts` 直接通过 `createAsyncDemo(...)` 懒加载 `TokenizerDemo.vue`、`SudokuDemo.vue`、`LaserBoxDemo.vue` 与 `KnowledgePlanet.vue`（配 `AsyncLoadingPlaceholder`），其专属 CSS 隔离在异步 chunk 内。

### 2. 学习模块与开发态 HMR
- 注册源：`docs/.vitepress/learning-modules.json`；内容源：`learning/{module}/`。
- `predev` / `prebuild` 运行 `build-learning-modules.mjs` 同步到 `docs/{id}/` 并生成 `learning-sidebars.json` 与 `learning-manifests.json`，本地同步产物自动标记为只读防误改。
- `npm run dev` 期间，`learningDevSyncPlugin` 实时监听 `learning/` 与 `data/knowledge-planet.json` 的改动并自动防抖同步，恢复真正的开发热更新体验。

### 3. 页面分区与交互工作台
- **首页 (`docs/index.md`)**：采用自定义 `homeSections:` 字段驱动 `HomeVPHomeFeatures.vue`（避免 VitePress 原生重复渲染第二份 DOM），右侧数学水印竖轨全部采用纯 CSS 锚定（零 JS 测量跳动）。
- **Demo 模块**：维护说明与存储模型统一收敛至 [`docs/.vitepress/theme/components/demos/README.md`](docs/.vitepress/theme/components/demos/README.md)。
- **Knowledge Planet**：唯一数据源 `data/knowledge-planet.json`，左侧公式通过 `virtual:kp-formulas` 在构建期预编译；完整维护说明见 [`docs/.vitepress/theme/components/knowledge-planet/README.md`](docs/.vitepress/theme/components/knowledge-planet/README.md)。
- **Collections (`/collections/*`)**：无独立顶栏与侧栏，经 `docs/miscellaneous.md` 内链访问。

## 常用命令

| 命令 | 用途 |
| --- | --- |
| `npm run dev` | 开发服务器（自动同步 + 实时监听 `learning/` 与知识星球 JSON） |
| `npm run typecheck` | 运行 `vue-tsc --noEmit` 严格类型检查 |
| `npm run test` | 运行 `node --test scripts/tests/site-plugins.test.mjs` 插件与路由单测 |
| `npm run check` | 全量门禁：`prebuild` + `typecheck` + `test` + `verify-site.mjs`（CI 必跑） |
| `npm run build` | 生产构建并生成 `sitemap.xml` |
| `npm run test:dist` | 运行构建产物冒烟测试（`dist-smoke.test.mjs`，CI 构建后必跑） |
| `npm run build:pages` / `preview:pages` | 模拟 GitHub Pages `/personal-homepage/` 子路径构建与预览 |
| `npm run kp:add` / `kp:remove` / `kp:redistribute` | 维护 Knowledge Planet 知识点与球面坐标 |
