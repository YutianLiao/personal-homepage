# Interactive Demos (Single Source Guide)

组件注册：`docs/.vitepress/theme/index.ts`（单层 `defineAsyncComponent` + `AsyncLoadingPlaceholder`）  
页面壳：`docs/demos/{id}/index.md`（仅含 `<ClientOnly><demo-xxx /></ClientOnly>`，勿在页面壳写正文）  
Gallery 卡片与截图：`docs/.vitepress/gallery-sections.ts` + `docs/public/gallery/demos/{id}.webp`

## 新增 Demo

1. 在 `docs/.vitepress/theme/components/demos/{id}/` 实现组件与按需专属样式
2. 在 `theme/index.ts` 通过 `createAsyncDemo(() => import(...))` 注册全局标签
3. 新建 `docs/demos/{id}/index.md`（`layout: page`、`pageClass: demo-page`、`outline: false`）
4. 在 `gallery-sections.ts` 添加卡片并放置压缩 WebP 截图到 `docs/public/gallery/demos/`

---

## Tokenizer Visualizer (`/demos/tokenizer/`)

- **核心组件**：`TokenizerDemo.vue`（左工作台 + 右 sticky 统计与详情表 + 底部折叠说明区；`<920px` 自动上下堆叠）
- **样式**：`tokenizer/tokenizer.css`（随组件按需加载）
- **算法模块**（`tokenizer/`）：`registry.ts`（`TOKENIZER_META` + 动态 `loadTokenizerModule`）、`utils.ts`（4 条轮换中英/代码/UTF-8 示例）、`whitespace` / `character` / `byte` / `unigram` / `bpe` / `wordpiece` 及其 `*Explanation.vue`
- **交互**：悬停与点击芯片锁定高亮并平滑滚动右侧表格对应行；BPE 按需动态加载 `js-tiktoken/lite` 与单个 rank（`cl100k_base` / `o200k_base`）；WordPiece 按需 fetch `docs/public/demos/tokenizer/bert-vocab.txt`

---

## Sudoku Lab (`/demos/sudoku/`)

- **核心组件**（`sudoku/`）：
  - `SudokuDemo.vue`（门禁 / 大厅 / 对局 / 弹窗状态机）、`SudokuLogin.vue`（口令登录 + 访客免密试玩 Guest Mode）
  - `SudokuTimer.vue`（独立局部计时器，隔离棋盘重渲染）
  - `SudokuLobby.vue`、`SudokuBoard.vue`（含弹窗/全站搜索开启时的键盘拦截守卫）、`SudokuGrid.vue`、`SudokuKeypad.vue`
  - `SudokuHallOfFame.vue`、`SudokuStats.vue`、`SudokuHistory.vue`、`SudokuConfetti.vue`、`SudokuSketchDecor.vue`
- **引擎与状态**：`engine/sudoku-engine.ts`、`composables/{useSudokuAuth,useSudokuGame,useSudokuPuzzles,useSudokuRecords,sudoku-storage}.ts`
- **样式**：`sudoku/sudoku.css`（随组件按需加载；`<1080px` 隐藏两侧素描，`<640px` 网格自适应缩放）
- **存储模型**：
  - `sessionStorage` (`sudoku-auth`)：门禁 / 访客会话态
  - `localStorage` (`sudoku-records-v1` / `sudoku-history-v1` / `sudoku-storage-mode-v1`)：最佳用时、历史记录与存储模式
  - `indexedDB` (`sudoku-lab-db`) + File System Access API：Chrome/Edge 可选本地文件双向同步，其余浏览器自动降级为 `localStorage`
- **题库**：`npm run prepare:sudoku` 生成分片至 `docs/.vitepress/theme/data/sudoku/`（按难度懒加载）
