---
name: vitepress-page-ops
description: >-
  personal-homepage(VitePress 站点)新增、修改、删除页面的标准流程与收尾清单。覆盖
  Learning 模块、Demo、Blog、Collections、Interest Journey、Knowledge Planet 与顶层单页;
  区分「内容源」与「构建产物」,处理 nav/sidebar 注册、内链、装饰资产,并在收尾时同步
  PAGE_CHECKLIST(校对进度 / 待校对要点 / Git 游标)与项目文档。当在该仓库里创建、改动、删除页面 / 路由 / 导航 / 学习模块 / Demo,
  或用户提到「加页面、改页面、删页面、加文章、加 Demo、加知识点、校对页面」时使用。
---

# VitePress 页面操作(personal-homepage)

在 `personal-homepage` 这个 VitePress 站点里 **新增 / 修改 / 删除** 任何页面时遵循本流程。目标:改对「内容源」而非「构建产物」,不漏掉导航、内链与文档同步,最后能构建通过。

## 黄金法则(先记住)

1. **顶层规则与文档是唯一事实源**:仓库根 `AGENTS.md`(硬约束入口)、`ARCHITECTURE.md`(目录结构、注册、命令)、`DESIGN.md`(视觉规范)、`WRITING_CONVENTIONS.md`(文案规范)、`PAGE_CHECKLIST.md`(本轮待目视项与 Git 游标)。本 skill 只是页面增删改流程导航。
2. **区分内容源 vs 构建产物**:凡是「构建同步 / 脚本生成」的目录或 JSON(`docs/{module}/`、`docs/public/data/knowledge-planet.json`、`learning-sidebars.json`、`learning-manifests.json`)均已 `.gitignore` 且本地设为只读,一律**勿手改**,改源头即可(`npm run dev` 期间自动实时同步热更新)。
3. **Gallery 与模块顶栏同步**:Interest Journey / Learning / Demo 的顶栏与照片总览统一读 `gallery-sections.ts`;新增或删除子页时同步该文件与 `docs/public/gallery/` 1280px 压缩 WebP 截图。Learning 模块顶栏与 Prev/Next 由 `learning-modules.json` 动态生成;Demo 通过 `theme/index.ts` 单层异步注册且专属 CSS 隔离在各自目录。
4. **零客户端数学/Mermaid 冗余**:Markdown LaTeX 与 Mermaid 流程图均在构建期编译(`markdown/katexPlugin.ts` + `markdown/mermaidSvg.ts`),禁止在客户端组件引入 `katex` 或 `mermaid`,禁止把 `README.md` 放进 `docs/public/`。
5. **收尾必做**:`npm run check`(含 `vue-tsc`、单元测试与 `verify-site.mjs`) + `npm run build` + `npm run test:dist` 验证 + 更新 `PAGE_CHECKLIST.md`。

## 第一步:判断页面类型

按路由前缀对号入座,决定「改哪里」和「怎么注册」:

| 页面类型 | 路由 | 内容源(改这里) | 构建产物(勿手改) | 导航 / 注册 |
| --- | --- | --- | --- | --- |
| Learning 文章 | `/hello-agent/*` | `learning/{module}/**/*.md` | `docs/{module}/` | `learning-modules.json`(模块级);顶栏/分页自动生成;Gallery 见 `gallery-sections.ts` |
| My Notes 笔记 | `/my-notes/*` | `learning/my-notes/NN-topic.md` + `index.md` | `docs/my-notes/` | `learning-modules.json` 的 `flat: true`;顶栏/分页自动生成;模块 Gallery 见 `gallery-sections.ts` |
| Demo | `/demos/*` | `docs/.vitepress/theme/components/demos/` + `docs/demos/{id}/index.md` | — | `theme/index.ts` 单层异步注册组件;页面内嵌 `<demo-xxx/>`;标题 / Gallery 见 `gallery-sections.ts` |
| Interest Journey | `/interest-journey/*` | `docs/interest-journey/*.md` | Knowledge Planet 数据:`docs/public/data/`(勿手改) | Gallery / 顶栏统一读 `gallery-sections.ts`;KP 数据走脚本 |
| 分区 Gallery | `/interest-journey/`、`/learning/`、`/demos/` | 对应 `docs/**/index.md` + `gallery-sections.ts` + `docs/public/gallery/` | — | `GalleryNavGroup.vue` + `SectionGallery.vue` |
| Collections | `/collections/*` | `docs/collections/*.md` | — | **无** nav/sidebar;经 `docs/miscellaneous.md` 内链进入;右栏画像见 `doc-aside-scientists.json` |
| Blog | `/blog/*` | `docs/blog/*.md`(含 `index.md`) | — | `config.ts` 的 `nav` 手写 `/blog/` 入口(全站 `sidebar: []`);文章经 `docs/blog/index.md` 列表手动登记 |
| 顶层单页 | `/`、`/cv`、`/miscellaneous` | `docs/index.md`、`docs/cv.md`、`docs/miscellaneous.md` | — | `config.ts` 的 `nav` **手写** |

拿不准归属时,回到 `ARCHITECTURE.md` 的同名章节核对。

## 修改页面

1. 用上表定位**内容源**文件(不要改 `docs/{module}/` 或 `docs/public/data/` 这类产物)。
2. 编辑内容源;涉及公式用 `$`/`$$`,矩阵换行 `\\`;图片放在该分部的 `assets/`。
3. 若是 Learning 文章,改完跑 `npm run build:learning-modules` 让 `docs/` 同步。
4. 若改动涉及 Knowledge Planet 数据,用脚本(见下)而非手改 JSON。
5. 走「收尾清单」。

## 新增页面

先按类型建内容源,再补注册与导航,最后收尾。

- **Learning 文章**:在 `learning/{module}/NN-slug/` 下加 `NN-标题.md`(frontmatter 里写 `title:`;中文文章同时写 `pageClass: zh-prose`,并在 frontmatter 后以 `# 标题` 起首);新分部需建 `NN-slug/part.json`(`{"title": "分部名"}`)。→ `npm run build:learning-modules`。sidebar 与 Prev/Next 自动生成,无需碰 `config.ts`。
- **My Notes 笔记**:在 `learning/my-notes/` 下加 `NN-topic.md`(一页是一篇完整笔记,frontmatter 写 `title:`)→ 在 `learning/my-notes/index.md` 增加 overview 链接 → `npm run build:learning-modules`。不要创建分部目录。
- **新 Learning 模块**:`learning-modules.json` 注册 `{id,title,sourceDir,route}`(水平顶栏 `module-top-navs.ts` 与 Learning 激活前缀会自动接入)→ 建 `learning/{id}/index.md` 及分部 → 在 `gallery-sections.ts` 的 `learning.items` 加模块卡片与截图 → 运行 `npm run check`。
- **Demo**:在 `docs/.vitepress/theme/components/demos/{id}/` 实现组件与按需专属 CSS → 在 `theme/index.ts` 用 `createAsyncDemo` 注册组件标签 → 建 `docs/demos/{id}/index.md`(`layout: page`、`pageClass: demo-page`、`outline: false`、内嵌 `<demo-xxx/>`)→ 在 `gallery-sections.ts` 加卡片与 WebP 截图 → 更新 `theme/components/demos/README.md`。
- **Interest Journey 页**:建 `docs/interest-journey/{slug}.md`(参考现有页设 `sidebar: false` 与 `pageClass`)→ 在 `gallery-sections.ts` 加卡片与截图。
- **Collections 页**:建 `docs/collections/{slug}.md` → 在 `docs/miscellaneous.md` 加入口内链(**这是唯一入口**)→ 如需右栏科学家素描,在 `doc-aside-scientists.json` 补映射。
- **Blog 文章**:建 `docs/blog/{YYYY-MM-slug}.md`(frontmatter 写 `title`/`date`)→ 在 `docs/blog/index.md` 按年份列表手动加链接(**唯一登记入口**,无 sidebar)。
- **顶层单页**:建 `docs/{slug}.md` → 在 `config.ts` 的 `nav` 手动加项。

## 删除页面

对称地拆掉「内容源 + 注册 + 导航 + 指向它的内链」:

1. **删内容源**:删对应源文件/目录(Learning 删 `learning/{module}/...`,其余删 `docs/...`)。
2. **同步产物**:Learning 删完跑 `npm run build:learning-modules`——脚本对当前模块执行「先删后拷」,并根据旧 sidebar 清理已退注册模块的构建目录。
3. **退注册**:整模块从 `learning-modules.json` 移除;整 Demo 删 `theme/index.ts` 注册、`docs/demos/{id}/` 页面、`docs/.vitepress/theme/components/demos/` 下对应源码与组件文件,并同步更新 `components/demos/README.md`。
4. **清导航**:Gallery 子页从 `gallery-sections.ts` 与 `docs/public/gallery/` 移除;Blog 文章从 `docs/blog/index.md` 列表移除;顶层单页从 `config.ts` 手写 `nav` 移除。
5. **清内链**:全局搜索指向该路由的链接并处理,重点 `docs/miscellaneous.md`(Collections 入口)、`docs/blog/index.md`、各页正文与 `doc-aside-scientists.json`。
6. **清资产**:删仅该页使用的 `docs/public/decorative/` 素材。
7. 走「收尾清单」。

## Knowledge Planet 数据(特例)

数据只改 `data/knowledge-planet.json`,**用脚本、勿手改 `docs/public/data/`**。详见 `docs/.vitepress/theme/components/knowledge-planet/README.md`。

```bash
npm run kp:add -- --l1 <id> --l2 <id> --title "..." [--familiarity N]
npm run kp:remove -- --id <pointId>
npm run kp:redistribute          # 重算球面坐标
npm run sync:knowledge-planet    # 仅同步 JSON → docs/public/data/
```

## PAGE_CHECKLIST(校对清单)

事实源:[`PAGE_CHECKLIST.md`](../../../PAGE_CHECKLIST.md)。全站路由存在性与内链已由 `verify-site.mjs` 自动门禁覆盖,清单不再手工维护全量路由花名册,仅承载两件事:**本轮待目视确认项(验完即清或留一行极短归档)** 与 **Git 检查游标**。

### 何时读游标

开始审视近期改动或做校对前:

1. 读清单顶部「Git 检查游标」
2. 跑 `git log <已检查到>..HEAD` 与 `git diff <已检查到> --stat`(含未提交 `git status` / `git diff`)
3. 把需要人工/浏览器目视核查的改动写入「待目视确认项」,再推进游标到当前 `HEAD`

### 改动后如何记账(收尾必做)

| 改动类型 | 写哪里 | 怎么写 |
| --- | --- | --- |
| 通用布局 / 全站 chrome(`tokens.css`、`styles/*.css`、`Layout.vue`、顶栏组件等) | **只写「通用布局与排版美学」一项** | 该项改回 `[ ]` 并写待目视要点;**不要**把其他无关已验收项全部取消勾选 |
| 单页内容或该页专属样式 / 文案 / Demo / KP 页内逻辑 | **对应主题/路由项** | 新增或将对应项改回 `[ ]`,写待目视要点 |
| 增删页面 | 对应主题/路由项 | 新增页追加 `[ ]` 待目视项;已删页若清单里存在残留待确认项则清理 |
| 人工 / Agent 完成目视校对 | 对应项 | 勾成 `[x] **主题/路由**（YYYY-MM-DD）：验收摘要`,或直接清理已完成项 |
| 已把本次 git 范围记入清单 | 顶部游标表 | 更新 commit / 完整 40 位 hash / 检查日期 |

勾选格式示例:`- [x] **Home (`/`)**（2026-12-14）：视觉与交互验收通过`。

## 收尾清单(每次操作后)

复制并逐项确认:

```
- [ ] 只改了内容源,没手改构建产物(docs/{module}/、docs/public/data/)
- [ ] 新增/删除的注册已到位(Learning: `learning-modules.json`;Demo: `theme/index.ts` 组件注册)
- [ ] My Notes 新增/删除笔记已同步 `learning/my-notes/index.md`
- [ ] Gallery 子页已同步 `gallery-sections.ts` 与 `docs/public/gallery/` WebP 截图
- [ ] 手写导航项已增删(顶层单页 `config.ts` nav;Blog 文章 `docs/blog/index.md` 列表)
- [ ] 内链完整:无指向已删页面的死链;新页有入口(尤其 Collections 经 miscellaneous)
- [ ] PAGE_CHECKLIST.md:本轮待目视确认项已更新(通用→「通用布局与排版美学」;单页→对应项);若已扫完 git 则推进游标
- [ ] 文案与站内 `withBase()` 链接符合 WRITING_CONVENTIONS.md(中英文标点分层、`-` 列表)
- [ ] `npm run check`、`npm run build` 与 `npm run test:dist` 均通过(会自动跑同步并校验注册、截图、肖像、产物预算与全站内链)
```

## 何时更新文档与本 skill(自更新)

顺序:**先项目文档,再本 skill**。

- **每次增删页面或产生需校对的改动**:必更 `PAGE_CHECKLIST.md`(路由、要点、必要时游标)。这是日常同步,不算改流程。
- **改了流程/约定本身**才更新文档:新增了一种页面类型、改了注册机制或目录约定、加了新脚本/命令、或改了校对清单的用法 → 更新仓库根 `ARCHITECTURE.md` / `README.md`;必要时更新 `WRITING_CONVENTIONS.md`。
- **仅当上述「流程/约定」变化后**,才回来更新本 `SKILL.md`,使「页面类型表 / 三个流程 / PAGE_CHECKLIST 规则 / 收尾清单」与项目保持一致。**日常增删单个页面不要改本 skill**——否则它会和文档重复、易过时。
- 判据:如果你这次操作让「未来别人加页面或记账校对的步骤」发生了变化,就更新文档(可能还有 skill);如果只是多/少了一个页面或多写了几条待校对要点,只更 `PAGE_CHECKLIST.md`。

## 参考文档

- 按任务复制的 Prompt 参考(不全量跑 skill 时用):[`PROMPT_REFERENCE.md`](PROMPT_REFERENCE.md)
- 目录结构 / 注册 / 命令:[`../../../ARCHITECTURE.md`](../../../ARCHITECTURE.md)
- 文档索引 / 快速开始:[`../../../README.md`](../../../README.md)
- 校对清单 / Git 游标:[`../../../PAGE_CHECKLIST.md`](../../../PAGE_CHECKLIST.md)
- 文案规范:[`../../../WRITING_CONVENTIONS.md`](../../../WRITING_CONVENTIONS.md)
- Knowledge Planet:[`../../../docs/.vitepress/theme/components/knowledge-planet/README.md`](../../../docs/.vitepress/theme/components/knowledge-planet/README.md)
- 站点配置(nav/sidebar):[`../../../docs/.vitepress/config.ts`](../../../docs/.vitepress/config.ts)
