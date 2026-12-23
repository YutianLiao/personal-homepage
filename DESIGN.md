# Site Design System

极简学术主页视觉规范。实现见 `docs/.vitepress/theme/tokens.css`、`custom.css` 及模块化样式目录 `docs/.vitepress/theme/styles/`（重型交互工作台样式随各自异步包按需加载）。

## 设计原则

- **期刊级学术排版**：高对比度人文衬线大标题与正文（`Source Serif 4 Variable` + `Noto Serif SC`）配利落无衬线导航与标签（`Source Sans 3 Variable` + `Noto Sans SC`）；`font-synthesis: none`，全连续可变字重（200–900 正体与斜体）彻底消除缺失字重与伪斜体。
- **清晰色彩对比度**：暖石纸面（`--site-bg: #faf8f4`）+ 深炭正文（`#1c1917`）+ 高可读辅助色（`--site-text-muted: #5e5853`，对比度 `> 6.4:1`，满足 WCAG AA+）；强调色 `--site-accent`（绯红 `#9f1239`），辅助色 `--site-secondary`（墨蓝 `#1e3a5f`）。
- **克制层次与微交互**：正文与首页以发丝分隔线建立节奏；交互工作台用 `.site-panel`；所有动画均遵循 `prefers-reduced-motion: reduce`。

## 字体与字号阶梯

| 用途 | 变量 | 栈 / 尺寸 |
| --- | --- | --- |
| 展示大标题 (`h1` / Hero / Demo 标题) | `--site-display-font` / `--site-h1-size` | Source Serif 4 Variable → Noto Serif SC；`clamp(1.45rem, 2.5vw, 1.82rem)`（桌面约 `29px`），`weight: 500`，`tracking: -0.024em` |
| 二级标题 (`h2`) | `--site-sans` / `--site-h2-size` | Source Sans 3 Variable 斜体；`clamp(1.12rem, 1.8vw, 1.25rem)`（桌面 `20px`），`weight: 500` |
| 三级标题 (`h3`) | `--site-sans` / `--site-h3-size` | Source Sans 3 Variable 斜体；`1.03125rem`（`16.5px`），`weight: 500` |
| 正文 | `--site-serif` / `--site-body-size` | Source Serif 4 Variable → Noto Serif SC；`0.9375rem`（`15px`），行高 `1.62` |
| 导航与目录 | `--site-nav-title-size` / `--site-nav-link-size` | 标题 `18.5px`，链接与右栏目录 `12.5px`，顶栏高 `56px` |
| 代码 / Token / 等宽计时 | `--vp-font-family-mono` | `ui-monospace, "Cascadia Code", Menlo, monospace`（代码块 `0.84rem` / `1.58`） |

拉丁字体由 `styles/fonts.css` 自托管（零外部渲染阻塞）；中文 Noto 字体非阻塞异步增强，本地优雅回退至 `Songti SC / PingFang SC`。

## 分层响应式策略

告别全站 `1024px` 刚性锁死，按页面类型实施分层响应式：

| 断点 | 布局与 chrome 策略 |
| --- | --- |
| `>= 1260px` | 顶栏展示张载横渠四句（经 `#nav-bar-title-after` SSR 直出，字号 `10.5px`）；全站 4 列顶栏 Grid 与文档右栏 **On this page** 分割线严格像素共线 |
| `1024px – 1259px` | 隐藏张载装饰保证顶栏宽松单行；保留 4 列顶栏与右侧 **On this page** + 科学家素描 |
| `960px – 1023px` | 保留桌面顶栏；文档页退化为清爽单栏阅读，隐藏右栏大纲与首页右侧水印 |
| `< 960px` | 切换清爽 Flex 顶栏 + 原生 `VPNavScreen` 纸面抽屉菜单（`GalleryNavGroup` 自动渲染分组子链）；Gallery `<768px` 退化为单列大卡片；首页 Timeline `<640px` 改为上下排版 |
| **重工作台** | Knowledge Planet 在宽屏三栏展示、`<900px` 左右栏折叠为轻轨并在展开时以磨砂抽屉覆盖星图；Tokenizer `<960px` 单栏堆叠；Sudoku `<900px` 棋盘与控制面板上下堆叠、`<640px` 数字盘切换为单行 9 键条；Laser Box `<960px` 光学暗箱与观测面板上下堆叠、支持暖石/暗室双腔体主题 |

全站所有页面统一使用「外层 `padding-inline: var(--site-gutter)` + 内层 `max-width: var(--site-page-max); margin-inline: auto;`」基准线，保证顶栏、Hero、正文与右栏在任意桌面宽度下精准对齐。

## 样式分层与加载时机

| 文件 | 职责 | 加载时机 |
| --- | --- | --- |
| `theme/styles/fonts.css` | 自托管拉丁可变字体 `@font-face` | 首屏全局 |
| `katex/dist/katex.min.css` | 经 `katexWoff2OnlyPlugin` 裁剪为仅 `.woff2` + `font-display: swap` | 首屏 CSS（字体仅在有公式页按需下载） |
| `theme/tokens.css` | 颜色 ramp、字号、间距、布局与 Token 芯片调色板 | 首屏全局 |
| `theme/styles/base.css` | Reset、`.site-panel`、素描融合、KaTeX / Mermaid SVG 学术排版、正文与页脚 | 首屏全局 |
| `theme/styles/nav.css` | Sticky 顶栏、Knowledge Planet 深空顶栏适配、移动抽屉、`GalleryNavGroup`、`ModuleTopNav` | 首屏全局 |
| `theme/styles/doc-layout.css` | 双栏/单栏文档、右栏 `On this page`、学习模块阅读时长与翻页器 | 首屏全局 |
| `theme/styles/gallery.css` | 三大分区编辑式照片画廊 | 首屏全局 |
| `theme/styles/home.css` | 首页 Hero、Sections、Timeline 与纯 CSS 锚定的右侧数学线稿竖轨 | 首屏全局 |
| `components/demos/tokenizer/tokenizer.css` | Tokenizer Visualizer 专属样式 | 访问 `/demos/tokenizer/` 时按需加载 |
| `components/demos/sudoku/sudoku.css` | Sudoku Lab 专属样式 | 访问 `/demos/sudoku/` 时按需加载 |
| `components/demos/laser-box/laser-box.css` | Laser Box 专属样式 | 访问 `/demos/laser-box/` 时按需加载 |

## Doc 右栏科学家素描

在桌面端（`>= 1024px`）出现 **On this page** 的文档页与分区 Gallery 总览页，于大纲下方 `1.05rem` 展示一位科学家铅笔肖像（2:3，SSR 首屏直出，路由切换时预解码平滑交叉淡入）。

- **唯一映射事实源**：[`docs/.vitepress/doc-aside-scientists.json`](docs/.vitepress/doc-aside-scientists.json)（不在此重复抄录列表）。
- **解析优先级**：单页 frontmatter `scientist: "<id>"`（或 `scientist: false` 禁用） → 按最长路由前缀匹配 `sections`。
- **素材规范**：存放于 `docs/public/decorative/scientist-sketches/{id}.webp`（360×540 压缩 WebP，白底灰线铅笔素描），经 `npm run check` 自动校验映射与图片存在性。

## 交互细节与可达性

- **焦点环**：除 Knowledge Planet 外，所有 `a` / `button` / `summary` / 表单控件 / `[role="button"]` / `[tabindex]` 的 `:focus-visible` 统一为 `2px` 绯红轮廓 + `3px` 偏移；选择器用 `:where()`（零权重），组件自有焦点样式仍可覆盖。
- **选区与滚动条**：`::selection` 为绯红 `16%` 透明底；根滚动条 `scrollbar-width: thin` + 暖灰滑块（Knowledge Planet 保留深空原生样式）。
- **打印**：`@media print` 隐藏顶栏、页脚、右栏、翻页器与数学水印，文档退化为单栏，外链追加 URL，标题与图表避免断页（该块刻意使用 `!important` 压过各布局的 `display` 规则）。
- **中文长文**：Frontmatter 设 `pageClass: zh-prose` 后，`h2` / `h3` / `blockquote` 改为直立（CJK 无真斜体，避免浏览器伪斜体），`h2` / `h3` 字重 `600`；英文页面保持斜体层级。
- **顶栏下拉组**（Interest Journey / Learning / Demo）：标签后带细 chevron 与直达链接区分，下拉卡片为不透明 `--site-surface`，不再透出正文。
- **分区 Gallery**：悬停时仅标题变绯红并展开下划线、图框边缘微染绯红（不再整卡下划线）；卡片数为奇数时最后一张通栏展示（图左文右）。
- **页脚与 404**：页脚采用上下两行排版（上行衬线斜体 `All men are created equal.`，下行无衬线 `Copyright © 2026 Yutian Liao`）；`NotFoundPage.vue` 通过 `#not-found` 插槽替换默认 404，给出首页 / CV / Learning / Demo 入口。

## 模块特色视觉

- **首页 Hero / Sections / Timeline**：柔和彩虹素描（`rainbow.webp`，49 KB）+ 纯 CSS 锚定右侧数学水印（Hero 数独 → Biography 区右侧几何 → Timeline 莫比乌斯环，统一为石墨灰线稿）。`Publications & Events` 暂无条目，已在 `docs/index.md` 以注释保留、待有内容再启用；Biography 卡片预览约 3–4 行。
- **Knowledge Planet**：全视口深空宇宙 + 顶栏深空磨砂一体化适配 + 零 `filter: blur` 高性能星云背景 + Three.js 球体与点击平滑轨道聚焦 + 可点击筛选的主题分布与 Top K 榜单。
- **构建期学术流程图**：`mermaid` 代码块在构建期渲染为遵循 `--site-*` 配色的内联 SVG 纸面图框，零客户端脚本。
