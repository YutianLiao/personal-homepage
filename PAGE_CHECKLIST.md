# 页面校对清单

校对状态与待校对要点的**唯一事实源**。路由列表须与全站页面保持同步。

## Git 检查游标

Agent / 人工扫 git、把改动写入下方「待校对」之后，把游标推进到当时的 `HEAD`。

| 字段 | 值 |
| --- | --- |
| **已检查到 (commit)** | `c529bb8` |
| **完整 hash** | `c529bb83f0aea70f11de33f71352b8ae638fab83` |
| **该提交说明** | 接着修复UI Bug v10 + 审视最近全部改动 |
| **检查日期** | 2026-07-25 |

**下次应从这里看起：**

```bash
git log --oneline c529bb8..HEAD
git diff c529bb8 --stat
# 若有未提交改动，再看：
git status -sb
git diff --stat
```

把新改动对应的「待校对要点」写入下方（通用 →「通用布局」；单页 → 对应路由），再更新本表游标。

## 怎么用

- `[ ]` = 待校对；`[x]` = 已校对，勾选时写上日期，如 `（2026-07-25）`
- **改了通用布局**（导航、On this page、tokens、`custom.css` 全站规则等）：只改「通用布局」一节——取消勾选并写要点；**不要**因此把下面各页全部改回 `[ ]`
- **只改某页内容 / 该页专属样式**：只动对应路由——改回 `[ ]` 并写要点
- **增删页面**：增删对应路由条目
- 校对完毕：勾上并写日期；可清空已完成的「待校对」要点，或留一行极短归档

---

## 通用布局

跨页 chrome：顶栏、张载装饰、GitHub / On this page 分割线共线、aside 间距、sticky 导航、全站 tokens 与 `custom.css` 桌面策略等。

- [ ] 顶栏与右栏共线 / 全站间距 （待校对）
  - 待校对：近期 UI Bug 系列改了 sticky 导航、`--site-aside-gap` / `--site-doc-top`、GitHub 左侧分割线与 On this page `border-left` 对齐、`<1200px` 隐藏张载；请在带 On this page 的文档页与首页目视确认共线与间距

---

## Home

- [ ] `/`

## Interest Journey

- [ ] `/interest-journey/`
- [ ] `/interest-journey/learning-archive`
- [ ] `/interest-journey/knowledge-planet`
  - 待校对：左右栏可折叠（`<1100px` 自动收起）+ `.km-page` 已恢复 `min-width: var(--site-min-width)`；窄窗横滑与折叠按钮可点性

## Miscellaneous

- [ ] `/miscellaneous`

## Collections

- [ ] `/collections/movies`
- [ ] `/collections/open-problems`

## CV

- [ ] `/cv`

## Blog

- [ ] `/blog/`
- [ ] `/blog/2026-05-hello-vitepress`
- [ ] `/blog/2021-07-warwick-sjtu-challenge`

## Learning

- [ ] `/learning/`
- [ ] `/hello-agent/`
- [ ] `/hello-agent/01-math-foundations/01-neural-networks`
- [ ] `/hello-agent/01-math-foundations/02-rnn`
- [ ] `/hello-agent/01-math-foundations/03-lstm`
- [ ] `/hello-agent/02-attention/01-seq2seq-tutorial`
- [ ] `/my-notes/`
- [ ] `/my-notes/01-cs336`

## Demo

- [ ] `/demos/`
- [ ] `/demos/tokenizer/`
- [ ] `/demos/sudoku/`
