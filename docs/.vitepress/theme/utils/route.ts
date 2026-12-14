/**
 * Shared route normalization & matching utilities for VitePress pages.
 * Handles GitHub Pages `base` prefix, `cleanUrls`, `/index.html`, and trailing slashes.
 */
export function normalizeRoutePath(routePath: string, baseRaw = "/"): string {
  const base = baseRaw.replace(/\/$/, "");
  let p = routePath.replace(/\/index\.html$/, "/");
  p = p.replace(/\/$/, "") || "/";
  if (base && (p === base || p.startsWith(`${base}/`))) {
    p = p.slice(base.length) || "/";
  }
  return p.startsWith("/") ? p : `/${p}`;
}

export function pathMatchesPrefix(path: string, prefix: string): boolean {
  const normalized = path.replace(/\/$/, "") || "/";
  const base = prefix.replace(/\/$/, "") || "/";
  if (base === "/") return normalized === "/";
  return normalized === base || normalized.startsWith(`${base}/`);
}

export function isExternalHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(url);
}
