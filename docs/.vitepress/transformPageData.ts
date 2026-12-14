import type { PageData, SiteConfig } from "vitepress";
import { transformLearningModulePageData } from "./transformLearningModule";
import { applyGalleryAsidePageData } from "./transformGalleryPages";

const SITE_ORIGIN = "https://yutianliao.github.io";

function toCanonicalPath(relativePath: string, base: string): string {
  let clean = relativePath.replace(/\\/g, "/").replace(/\.md$/, "");
  if (clean === "index") clean = "";
  else if (clean.endsWith("/index")) clean = `${clean.slice(0, -"/index".length)}/`;
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  return `${SITE_ORIGIN}${normalizedBase}${clean}`;
}

export async function transformPageData(
  pageData: PageData,
  ctx: { siteConfig: SiteConfig }
) {
  await transformLearningModulePageData(pageData, ctx);
  applyGalleryAsidePageData(pageData);

  // Per-page Open Graph & canonical metadata
  const base = ctx.siteConfig.site.base || "/";
  const pageTitle = pageData.title
    ? `${pageData.title} | ${ctx.siteConfig.site.title}`
    : ctx.siteConfig.site.title;
  const pageDescription =
    pageData.description ||
    String(pageData.frontmatter.description ?? "") ||
    ctx.siteConfig.site.description;
  const canonical = toCanonicalPath(pageData.relativePath, base);

  const head = (pageData.frontmatter.head ??= []) as Array<[string, Record<string, string>]>;
  head.push(
    ["link", { rel: "canonical", href: canonical }],
    ["meta", { property: "og:title", content: pageTitle }],
    ["meta", { property: "og:description", content: pageDescription }],
    ["meta", { property: "og:url", content: canonical }],
    ["meta", { name: "twitter:title", content: pageTitle }],
    ["meta", { name: "twitter:description", content: pageDescription }]
  );
}
