# Writing Conventions

This file defines style constraints across site pages, stratified by content language and page type.

## 1. English Pages & Structured Resource Archives

Applies to English pages (`/`, `/cv`, `/miscellaneous`, `/collections/*`, gallery overviews) and structured resource indices (`/interest-journey/learning-archive`):

- Use standard ASCII punctuation: `, . : ; ? ! ( ) [ ] { } ' " - /`.
- Do not use full-width CJK punctuation in structural fields, metadata, or English bullets.
- Keep unordered list markers as `-` only.
- Use `|` as the inline metadata separator when needed.
- Use ASCII ellipsis `...` instead of the single-character ellipsis (`…`).
- Ensure zero invisible formatting characters (such as `\u200b` zero-width spaces or `\u00a0` non-breaking spaces) leak from external copy-paste.

## 2. Chinese Long-Form Notes, Blog Posts & Interactive Demo Copy

Applies to Chinese articles and tutorials (`learning/hello-agent/**`, `learning/my-notes/**`, Chinese posts in `docs/blog/**`) as well as Chinese UI/explanatory copy inside interactive components (`TokenizerDemo`, `SudokuDemo`, `LaserBoxDemo`, `KnowledgePlanet`):

- Use standard Chinese full-width punctuation in Chinese prose (`，。：；？！（）「」——`), while keeping code spans, LaTeX math (`$...$` / `$$...$$`), URLs, and English identifiers in ASCII punctuation.
- Chinese prose pages (`learning/hello-agent/**`) open with an H1 matching the frontmatter `title` and set `pageClass: zh-prose` so headings and callouts render upright.
- Keep unordered list markers as `-` (ordered steps may use `1. 2. 3.`).
- Do not mix half-width `,` or `:` inside pure Chinese sentences (including `config.ts` site metadata).

## 3. Link Rules

- Preserve original link granularity from source material.
- Only linked source text should be wrapped in Markdown links.
- Never merge adjacent links into one combined link.
- Keep non-linked text as plain text.
- Internal links in Vue components must wrap root-relative paths with VitePress `withBase()` so GitHub Pages subpath deployments (`/personal-homepage/`) resolve properly.

## 4. Markdown Rules

- Keep heading hierarchy consistent: `#` -> `##` -> `###`.
- Keep one blank line between headings and lists.
- Prefer concise one-line bullets in index and archive pages.
