# personal-homepage

Yutian Liao 的个人学术主页 — VitePress + Vue 3 + 构建期 KaTeX / Mermaid SVG + 交互工作台。

## 快速开始

```bash
npm install
npm run dev
# → http://localhost:5173
```

`predev` 会自动同步学习模块、Knowledge Planet 数据与数独题库；开发期间 `learning/` 与 `data/knowledge-planet.json` 保存时自动实时同步热更新。

## 文档索引

| 文档 | 内容 |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | 顶层协作规则、单一事实源与硬约束（Agent 必读入口） |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | 目录结构、模块注册、构建管线、常用命令 |
| [`DESIGN.md`](DESIGN.md) | 视觉规范、自托管可变字体、tokens 与分层响应式策略 |
| [`WRITING_CONVENTIONS.md`](WRITING_CONVENTIONS.md) | 中英文分层标点、链接粒度与 Markdown 写法 |
| [`PAGE_CHECKLIST.md`](PAGE_CHECKLIST.md) | 本轮待目视确认项与 Git 检查游标 |
| [`docs/.vitepress/theme/components/demos/README.md`](docs/.vitepress/theme/components/demos/README.md) | Tokenizer / Sudoku 交互 Demo 唯一维护说明 |
| [`docs/.vitepress/theme/components/knowledge-planet/README.md`](docs/.vitepress/theme/components/knowledge-planet/README.md) | 3D Knowledge Planet 唯一维护说明 |

## 主要页面

- **Demo**：`/demos/` 照片导航页 → Tokenizer Visualizer、Sudoku Lab
- **Learning**：`/learning/` 照片导航页 → Hello Agent、My Notes
- **Interest Journey**：`/interest-journey/` 照片导航页 → Learning Archive、Knowledge Planet
- **Collections**：经 Miscellaneous 页内链访问

## 校验、构建与预览

GitHub Actions 在部署前自动运行 `npm run check`（产物同步 + `vue-tsc` 类型检查 + `node --test` 单测 + 全站内链/资产/边界门禁）、`npm run build` 与 `npm run test:dist`（构建产物预算、SSR 与卫生冒烟测试）。本地模拟 Pages 子路径构建与预览：

```bash
npm run check
npm run preview:pages
```
