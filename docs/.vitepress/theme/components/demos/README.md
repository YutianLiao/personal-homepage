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

- **核心组件**：`TokenizerDemo.vue`（粒度谱系选择 + 左侧输入 / 切分结果 / 构成比例条 / 内嵌 Token 显微检视条 + 右侧 sticky 对比柱图与 Token 明细表 + 底部「原理与直觉」双栏精讲）
- **样式**：`tokenizer/tokenizer.css`（随组件按需加载；`<960px` 单栏堆叠）
- **算法模块**（`tokenizer/`）：`registry.ts`（`TOKENIZER_META` 粒度谱系 + 按需 `loadTokenizerModule`）、`utils.ts`（5 条中英 / 演讲 / 代码 / 公式与 Emoji / 数字算术示例）、`byte` / `character` / `bpe` / `wordpiece` / `unigram` / `whitespace` 及其带图解轨迹与一键互动实验的 `*Explanation.vue`
- **交互**：悬停与点击 token 双向高亮并容器内定位明细表（不触发表外页面跳转）；支持一键补全全部词表对比；BPE 按需动态加载 `js-tiktoken/lite` 与单个 rank（`cl100k_base` / `o200k_base`）；WordPiece 按需 fetch `docs/public/demos/tokenizer/bert-vocab.txt`

---

## Sudoku Lab (`/demos/sudoku/`)

- **核心组件**（`sudoku/`）：
  - `SudokuDemo.vue`（门禁 / 大厅 / 专注双栏对局 / 统一标签式参考抽屉状态机）、`SudokuLogin.vue`（9×9 经典推导示意 + 访客免密试玩 + SHA-256 口令解锁）
  - `SudokuLobby.vue`（五档难度卡 + 随难度切换题面稀疏度的 9×9 密度示意图 + 玩法速览）
  - `SudokuBoard.vue`（含弹窗 / 全站搜索开启时的键盘拦截守卫、日间/夜间双棋盘主题）、`SudokuGrid.vue`（含同数字与候选笔记同步高亮）、`SudokuPlayPanel.vue`（计时进度条、3×3 数字盘、未填满提交保护、内联完成/失败复盘面板）、`SudokuKeypad.vue`、`SudokuTimer.vue`
  - `SudokuHallOfFame.vue`（世锦赛标尺对比 + WSC 历届冠军表）、`SudokuStats.vue`、`SudokuHistory.vue`（按难度筛选 + 备份同步）、`SudokuConfetti.vue`
- **引擎与状态**：`difficulty.ts`、`engine/sudoku-engine.ts`、`composables/{useSudokuAuth,useSudokuGame,useSudokuPuzzles,useSudokuRecords,sudoku-storage}.ts`
- **样式**：`sudoku/sudoku.css`（随组件按需加载；`<900px` 棋盘与控制面板上下堆叠，`<640px` 键盘切换为单行 9 键条）
- **存储模型**：
  - `sessionStorage` (`sudoku-auth`)：门禁 / 访客会话态
  - `localStorage` (`sudoku-records-v1` / `sudoku-history-v1` / `sudoku-storage-mode-v1`)：最佳用时、历史记录与存储模式
  - `indexedDB` (`sudoku-lab-db`) + File System Access API：Chrome/Edge 可选本地文件双向同步，其余浏览器自动降级为 `localStorage`
- **题库**：`npm run prepare:sudoku` 生成分片至 `docs/.vitepress/theme/data/sudoku/`（按难度懒加载）
