# 页面目视校对清单

本文件只记录**待人工/浏览器目视确认的视觉与交互要点**与 **Git 检查游标**。全站路由存在性、模块注册、内链、类型检查与资产完整性已交由 `npm run check`（`vue-tsc` + `node --test` + `verify-site.mjs`）自动门禁覆盖，不再在此手工维护全量路由花名册。

## Git 检查游标

| 字段 | 值 |
| --- | --- |
| **已检查到 (commit)** | `e1441a2`（含 2026-12-14 精致紧凑字阶与纵向节奏校准改动） |
| **完整 hash** | `e1441a25d221c1b211efa45a094494ec6a32d0f4` |
| **检查日期** | 2026-12-14 |

## 待目视确认项（验完即清）

- [x] **通用布局与排版美学**（2026-12-14，桌面 1440×900 + 手机 390×844 浏览器验收通过）：精致紧凑学术字阶生效（正文 `15px / 1.62`、`h1` 约 `29px`、`h2` `20px`、顶栏 `56px`、张载四句 `10.5px` SSR 直出），桌面顶栏 GitHub 分割线与 `On this page` 偏差 `0 px`，首页首屏一屏覆盖 Hero + 三大 Section + Timeline 标题，手机抽屉紧贴 `y=56px` 且完全不透明、全站零横向溢出
- [x] **Home (`/`)**（2026-12-14）：`rainbow.webp`（49 KB）、右侧数学水印、Biography 弹窗（Focus Trap + Esc）、5 条完整 Timeline 均验收通过
- [x] **Learning & 数学/流程图 (`/hello-agent/*`)**（2026-12-14）：构建期 KaTeX 公式（0 `.katex-error`）与 6 张学术风 Mermaid SVG 流程图、Alan Turing 素描、`ModuleTopNav` 悬停+点击锁定均验收通过
- [x] **Knowledge Planet (`/interest-journey/knowledge-planet`)**（2026-12-14）：深空顶栏一体化、低负载渐变星云、3 条修正后的拉马努金/Eisenstein 公式、主题分布点击筛选、Top K 点击聚焦与详情浮层均验收通过
- [x] **Demo — Tokenizer (`/demos/tokenizer/`)**（2026-12-14）：一键分段药丸按钮切换算法/词表、4 条轮换示例、点击芯片联动高亮表格、BPE 分词均验收通过
- [x] **Demo — Sudoku (`/demos/sudoku/`)**（2026-12-14）：访客免密试玩入口、HUD 单计时器、放弃确认弹窗下 `Enter` 防误提交守卫均验收通过
