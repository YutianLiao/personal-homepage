import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitepress";
import { transformPageData } from "./transformPageData";
import { katexMarkdownPlugin } from "./markdown/katexPlugin";
import { mermaidSvgMarkdownPlugin } from "./markdown/mermaidSvg";
import {
  katexWoff2OnlyPlugin,
  kpFormulasVirtualPlugin,
  learningDevSyncPlugin
} from "./plugins/siteVitePlugins";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "../..");

const repoName = process.env.GITHUB_REPOSITORY?.split("/")[1];
const base = repoName ? `/${repoName}/` : "/";
const siteOrigin = "https://yutianliao.github.io";
const siteUrl = `${siteOrigin}${base}`;

// Async non-blocking CJK font stylesheet (Latin fonts are self-hosted via Fontsource Variable)
const cjkFontsHref =
  "https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600&family=Noto+Serif+SC:wght@400;500;600&display=swap";

export default defineConfig({
  base,
  lang: "en-US",
  title: "Yutian Liao",
  description: "Academic personal homepage — Mathematics, Optimization, AI, study notes, and interactive demos.",
  cleanUrls: true,
  // Dev-facing README.md files (module sources) are excluded from public routes.
  srcExclude: ["**/README.md"],
  appearance: false,
  sitemap: {
    hostname: siteUrl
  },
  transformPageData,
  markdown: {
    config(md) {
      katexMarkdownPlugin(md);
      mermaidSvgMarkdownPlugin(md);
    }
  },
  vite: {
    plugins: [
      katexWoff2OnlyPlugin(),
      kpFormulasVirtualPlugin(),
      learningDevSyncPlugin(projectRoot)
    ],
    build: {
      cssCodeSplit: true
    }
  },
  head: [
    ["link", { rel: "icon", type: "image/svg+xml", href: `${base}favicon.svg` }],
    ["meta", { name: "theme-color", content: "#faf8f4" }],
    ["meta", { property: "og:type", content: "website" }],
    ["meta", { property: "og:site_name", content: "Yutian Liao" }],
    ["meta", { name: "twitter:card", content: "summary" }],
    // Non-blocking CJK webfont enhancement; falls back immediately to local Songti SC / PingFang SC
    ["link", { rel: "preconnect", href: "https://fonts.googleapis.com" }],
    ["link", { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" }],
    [
      "link",
      {
        rel: "preload",
        as: "style",
        href: cjkFontsHref,
        onload: "this.onload=null;this.rel='stylesheet'"
      }
    ],
    [
      "noscript",
      {},
      `<link rel="stylesheet" href="${cjkFontsHref}">`
    ]
  ],
  themeConfig: {
    outline: {
      level: [2, 3],
      label: "On this page"
    },
    nav: [
      { text: "Home", link: "/" },
      {
        component: "GalleryNavGroup",
        props: { sectionId: "interest-journey" }
      },
      { text: "Miscellaneous", link: "/miscellaneous" },
      { text: "CV", link: "/cv" },
      { text: "Blog", link: "/blog/" },
      {
        component: "GalleryNavGroup",
        props: { sectionId: "learning" }
      },
      {
        component: "GalleryNavGroup",
        props: { sectionId: "demos" }
      }
    ],
    /** Full-site: no left sidebar — module nav lives in ModuleTopNav. */
    sidebar: [],
    socialLinks: [{ icon: "github", link: "https://github.com/YutianLiao/personal-homepage" }],
    search: {
      provider: "local"
    },
    footer: {
      message: "Written in Markdown. Set in Source Serif 4 and Source Sans 3.",
      copyright: "Copyright © 2026 Yutian Liao"
    }
  }
});
