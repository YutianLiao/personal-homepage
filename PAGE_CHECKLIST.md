# 页面目视校对清单

本文件只记录**待人工/浏览器目视确认的视觉与交互要点**与 **Git 检查游标**。全站路由存在性、模块注册、内链、类型检查与资产完整性已交由 `npm run check`（`vue-tsc` + `node --test` + `verify-site.mjs`）自动门禁覆盖，不再在此手工维护全量路由花名册。

## Git 检查游标

| 字段 | 值 |
| --- | --- |
| **已检查到 (commit)** | `ad573c8`（2026-12-23 将页脚改为上下两行排版：`All men are created equal.` / `Copyright © 2026 Yutian Liao`） |
| **完整 hash** | `ad573c8896eef1a6a41590be683d34c47ea122bc` |
| **检查日期** | 2026-12-23 |

## 待目视确认项（验完即清）

- [x] **审美细节打磨**（2026-12-22，桌面 1440×900 + 手机 390×844 浏览器验收通过）：全局绯红焦点环 / 选区色 / 细滚动条 / 打印样式；中文文章（`zh-prose`）标题直立且补齐 `h1`；顶栏下拉组 chevron 与不透明下拉卡片；Gallery 悬停仅标题变色、奇数卡片最后一张通栏；手机 Mermaid 横向滚动；首页去重复分割线、右栏线稿统一石墨灰、Biography 预览 3–4 行、隐藏空的 Publications；自定义 404、页脚文案、`/cv` 日期去代码药丸、Miscellaneous 第 3 张照片去黑边；4 张陈旧 Gallery 封面（Learning Archive / Knowledge Planet / Hello Agent / My Notes）重拍为当前设计
- [x] **通用布局与排版美学**（2026-12-14，桌面 1440×900 + 手机 390×844 浏览器验收通过）：精致紧凑学术字阶生效（正文 `15px / 1.62`、`h1` 约 `29px`、`h2` `20px`、顶栏 `56px`、张载四句 `10.5px` SSR 直出），桌面顶栏 GitHub 分割线与 `On this page` 偏差 `0 px`，首页首屏一屏覆盖 Hero + Biography + Areas of Interest + Timeline 标题，手机抽屉紧贴 `y=56px` 且完全不透明、全站零横向溢出
- [x] **Home (`/`)**（2026-12-14）：`rainbow.webp`（49 KB）、右侧数学水印、Biography 弹窗（Focus Trap + Esc）、5 条完整 Timeline 均验收通过
- [x] **Learning & 数学/流程图 (`/hello-agent/*`)**（2026-12-14）：构建期 KaTeX 公式（0 `.katex-error`）与 6 张学术风 Mermaid SVG 流程图、Alan Turing 素描、`ModuleTopNav` 悬停+点击锁定均验收通过
- [x] **Knowledge Planet (`/interest-journey/knowledge-planet`)**（2026-12-14）：深空顶栏一体化、低负载渐变星云、3 条修正后的拉马努金/Eisenstein 公式、主题分布点击筛选、Top K 点击聚焦与详情浮层均验收通过
- [x] **Demo — Tokenizer (`/demos/tokenizer/`)**（2026-12-15，桌面 1440×900 / 1280×800 + 手机 390×844 浏览器验收通过）：6 算法粒度谱系与实时计数、Token 构成比例条、内嵌显微检视条、长 UTF-8 字节换行、无整页跳动明细表联动、BPE `cl100k_base` / `o200k_base` 切换及 6 篇带图解轨迹与一键互动实验的说明页均验收通过，零报错零横向溢出
- [x] **Demo — Sudoku (`/demos/sudoku/`)**（2026-12-15，桌面 1440×900 + 手机 390×844 浏览器验收通过）：零门禁直达选关大厅、五档难度卡联动真实题面密度示意图、统一标签式名人堂/统计/历史抽屉、日/夜双主题棋盘、候选笔记同数字同步高亮、未填满提交自动定位保护、放弃弹窗键盘守卫及移动端单行 9 键条均验收通过，零报错零横向溢出
- [x] **Demo — Laser Box (`/demos/laser-box/`)**（2026-12-21，桌面 1440×900 / 1280×800 + 手机 390×844 浏览器验收通过）：5 章 100 关渐进唯一解题库、四周脉冲激光探测（出口配对 + ToF 光程 + 硬核盲测切换）、盒内零剧透 SVG 实时推演光路与镜面反射高光、`1–16` 镜无卡顿随机唯一解生成器、暖石/暗室双光学腔体主题及 `/demos/` 三卡片画廊排版均验收通过，零报错零横向溢出
