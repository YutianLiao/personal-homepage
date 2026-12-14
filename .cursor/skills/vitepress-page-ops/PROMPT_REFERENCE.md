# Prompt 参考（vitepress-page-ops）

本 skill 覆盖面大，**多数任务只需引用 skill + 点名本次范围**，不必每次跑完全部流程。  
把下面 prompt 复制到对话里，按注释改占位符即可。

**Skill 路径（所有 prompt 共用前缀）：**

```text
/Users/lixiang/Desktop/TheBrain/Yutian Liao/personal-homepage/.cursor/skills/vitepress-page-ops/SKILL.md
```

下文用 `{SKILL}` 代表上面这一行。

---

## 怎么选

| 你想做什么 | 用哪条 |
| --- | --- |
| 大扫除：删遗留文件/文档、对齐现状、查逻辑、看要不要改 skill | [1. 全量审视与收尾](#1-全量审视与收尾) |
| 只根据 git 游标更新校对清单 | [2. 只更新 PAGE_CHECKLIST](#2-只更新-page_checklist) |
| 目视校对完，勾选 + 写日期 | [3. 标记校对完成](#3-标记校对完成) |
| 加一篇文章 / 笔记 / Demo / Collections… | [4. 新增页面](#4-新增页面) |
| 改已有某页内容或样式 | [5. 修改指定页面](#5-修改指定页面) |
| 删掉某页并清注册/内链 | [6. 删除页面](#6-删除页面) |
| 知识星球增删点 / 重算坐标 | [7. Knowledge Planet 数据](#7-knowledge-planet-数据) |
| 只动导航、aside、tokens 等全站 chrome | [8. 通用布局 / UI chrome](#8-通用布局--ui-chrome) |
| 流程变了，同步 ARCHITECTURE / README / skill | [9. 同步项目文档与 skill](#9-同步项目文档与-skill) |
| 看最近一串提交有没有遗留、未同步、潜在 bug | [10. 审视近期提交系列](#10-审视近期提交系列) |

---

## 1. 全量审视与收尾

**场景：** 大改一轮之后，或隔很久再回来，想确认仓库干净、文档=现状、无明显逻辑洞，并判断 skill 要不要跟着改。

```text
{SKILL} 我需要你参考这个 skill，做一次全量审视（先读 AGENTS / ARCHITECTURE / README / PAGE_CHECKLIST / DESIGN / WRITING_CONVENTIONS，再动手）：

1. 审视全部项目内容，删除现在不在页面使用或者显示的文件和脚本，要求整个项目不存在历史遗留文件（注意：只删真正无引用的；构建产物目录不要当「源」去手改，该清的用脚本再生）
2. 审视全部项目文档，删除历史遗留的记录，保证文档就是目前项目的写照（没有过时步骤、已删路由、失效命令）
3. 按照目前项目更新全部文档（含 PAGE_CHECKLIST 待目视确认项；若扫了 git 则推进游标）
4. 审视全部项目，查看是否有不符合逻辑的问题没有修复；先列出再改，不确定的标出来问我
5. 最后，查看这个 skill 是否要更新（仅当「加页面/校对的流程」变了才改 SKILL.md；日常增删单页不要改 skill）

改完后用简短中文汇报：删了什么、文档改了什么、发现但未改的问题、skill 是否更新及原因。
```

---

## 2. 只更新 PAGE_CHECKLIST

**场景：** 已经改完代码，或只想记账/扫 git，不扩 scope 改别的文件。

```text
{SKILL} 我需要你参考这个 skill 里「PAGE_CHECKLIST」一节，只更新 PAGE_CHECKLIST.md，不要改业务代码或其他文档：

1. 读清单顶部「Git 检查游标」
2. 跑 git log / git diff：从「已检查到」到 HEAD，并检查未提交改动
3. 把需要目视确认的新改动写入「待目视确认项」：
   - 通用布局 / 全站 chrome → 只更新「通用布局与排版美学」一项（不要把其他无关项全部取消勾选）
   - 单页内容或专属改动 → 追加或将对应主题/路由项改回 [ ]
4. 记完后把游标推进到当前 HEAD（填 commit / 完整 40 位 hash / 今天日期）

汇报：扫了哪些 commit、写了哪些待校对要点、游标新值。
```

---

## 3. 标记校对完成

**场景：** 你（或 Agent 按你的确认）已经目视过某些页/通用布局，只需勾选收尾。

```text
{SKILL} 参考 PAGE_CHECKLIST 规则，把下列项标为已校对（今天日期 YYYY-MM-DD），可清空已完成的「待校对」要点或留一行极短归档。不要改页面代码。

要勾选的项：
- 通用布局与排版美学：是 / 否
- 主题 / 路由：{例如 CV (`/cv`)、Tokenizer (`/demos/tokenizer/`)、Knowledge Planet}

格式示例：- [x] **CV (`/cv`)**（2026-12-14）：视觉与交互验收通过
```

---

## 4. 新增页面

**场景：** 加 Learning 文章、My Notes、Demo、Blog、Collections、Interest Journey 子页或顶层单页。

```text
{SKILL} 我需要你参考这个 skill，新增一个页面（改内容源，不要手改构建产物）：

- 类型：{Learning 文章 / My Notes / 新 Learning 模块 / Demo / Blog / Collections / Interest Journey / 顶层单页}
- 标题 / slug：{…}
- 要点内容：{一句话或大纲}
- 若需 Gallery：{要/不要；截图是否稍后我自己补}

按 skill 完成注册、导航/内链、构建同步，走收尾清单（含 `npm run check && npm run build && npm run test:dist`）；在 PAGE_CHECKLIST 追加本轮待目视确认项（`[ ]`）；通用 chrome 没动就不要动「通用布局与排版美学」项。
最后告诉我本地预览路径。
```

---

## 5. 修改指定页面

**场景：** 改某一页文案、结构或该页专属样式/组件，不动全站布局。

```text
{SKILL} 我需要你参考这个 skill，修改指定页面（先定位内容源再改）：

- 路由：{例如 /hello-agent/01-math-foundations/01-neural-networks}
- 要改什么：{…}
- 不要动：{例如全站 tokens.css / styles/*.css / 其他页面}

Learning 改完跑 build:learning-modules（或 dev 实时同步）；KP 数据用脚本。收尾更新 PAGE_CHECKLIST 对应待目视项（`[ ]`）。除非本次也改了全站 chrome，否则不要改「通用布局与排版美学」项。
```

---

## 6. 删除页面

**场景：** 下线某篇文章 / Demo / Collections，需要对称拆干净。

```text
{SKILL} 我需要你参考这个 skill 的「删除页面」流程，删除：

- 路由：{…}
- 是否同时删仅该页使用的 decorative / gallery 截图：{是/否}

要求：内容源 + 注册 + 导航 + 内链 + PAGE_CHECKLIST 对应待确认项（若有）一并清理；全局搜死链；Learning 走构建脚本清产物。删前先列出将删除的路径让我确认，我回复确认后再删。
```

---

## 7. Knowledge Planet 数据

**场景：** 只维护知识点，不改三栏布局代码。

```text
{SKILL} 参考 skill 里 Knowledge Planet 数据特例与 `docs/.vitepress/theme/components/knowledge-planet/README.md`：

- 操作：{add / remove / redistribute / 仅 sync}
- 参数：{l1 / l2 / title / id / familiarity…}

用脚本改 data/knowledge-planet.json，勿手改 docs/public/data/。收尾后在 PAGE_CHECKLIST 的 /interest-journey/knowledge-planet 写下待校对要点（若影响展示）。
```

---

## 8. 通用布局 / UI chrome

**场景：** 顶栏、张载、GitHub / On this page 共线、tokens、sticky、全站 `styles/*.css`——影响多页，但清单只记「通用布局与排版美学」。

```text
{SKILL} 我需要你参考这个 skill，只处理通用布局 / 全站 chrome：

- 目标：{例如 GitHub 左边分割线与 On this page 左边分割线在所有带大纲页面对齐}
- 相关文件优先：tokens.css、custom.css、styles/*.css、Layout.vue、顶栏相关组件；不要顺手改各页 Markdown 正文

改完：
1. PAGE_CHECKLIST「通用布局与排版美学」改回 [ ] 并写待目视要点（不要把其他无关项全部取消勾选）
2. 若你扫了 git，推进游标
3. 用通俗中文说明改了什么、我该打开哪些页目视
```

---

## 9. 同步项目文档与 skill

**场景：** 注册方式、目录约定、校对流程、新脚本等「流程」变了，要让文档和 skill 跟上；不是日常加一篇文章。

```text
{SKILL} 参考「何时更新文档与本 skill」：先项目文档、再 skill。

本次流程/约定变化是：{简述，例如 PAGE_CHECKLIST 增加了 Git 游标}

请：
1. 更新 ARCHITECTURE.md / README.md（及若涉及的 DESIGN / WRITING_CONVENTIONS / 模块 README）
2. 仅当加页面或校对的步骤变了，才更新 SKILL.md（页面类型表 / 收尾清单 / PAGE_CHECKLIST 规则）
3. 日常路由增删只动 PAGE_CHECKLIST，不要为单页去改 skill
4. 对照现状删掉文档里的过时描述

汇报改了哪些文档、skill 改了哪几段。
```

---

## 10. 审视近期提交系列

**场景：** 刚合完一串「接着修复 UI Bug vN」或功能迭代，只审查不扩大重构（可先只读，再按你确认修改）。

```text
{SKILL} 我需要你参考这个 skill，审视最近提交系列（先读再结论，默认先不改代码，除非我明确说「直接修」）：

- 范围：{例如从 commit A 到 HEAD，或「接着修复UI Bug」整串}
1. 审视改动内容：是否有历史遗留文件、死选择器、过时文档
2. 审视现在的设计：是否有该同步却没同步的东西（gallery-sections、PAGE_CHECKLIST、DESIGN、注册表等）
3. 审视是否有潜在 bug（给出文件与通俗说明）
4. 按 PAGE_CHECKLIST 规则：若只审查，把待校对要点与游标更新写入清单；若发现问题要修，等我确认后再动

最后按「遗留 / 未同步 / 潜在 bug」三块用中文汇总。
```

---

## 组合用法提示

- **改页 + 记账：** 用 [5] 或 [8]，收尾自带 PAGE_CHECKLIST；不必再单独跑 [2]，除非你想只补清单。
- **大扫除前先收窄：** 若只怀疑文档过时，可先跑 [9] 或 [2]，不必上 [1]。
- **Prompt 里写清「不要做的事」** 比写「要做的事」更能省 token（例如「不要改 Demo」「不要更新 skill」）。

维护本文件：新增高频任务时加一节即可；不必把具体页面列表抄进来（全站路由覆盖由 `verify-site.mjs` 自动校验，分区注册源见 `gallery-sections.ts` 与 `learning-modules.json`）。
