import { computed, nextTick, onMounted, ref, watch } from "vue";
import { onContentUpdated, useData, useRoute } from "vitepress";
import registry from "../../doc-aside-scientists.json";
import { isGalleryAsidePath } from "../../gallery-sections";
import { normalizeRoutePath, pathMatchesPrefix } from "../utils/route";

export type DocAsideScientist = {
  id: string;
  name: string;
  image: string;
};

type ScientistEntry = { name: string; image: string };
type SectionEntry = { prefix: string; scientist: string };

const scientists = registry.scientists as Record<string, ScientistEntry>;
const sections = ([...registry.sections] as SectionEntry[]).sort(
  (a, b) => b.prefix.length - a.prefix.length
);

function resolveSectionScientistId(path: string): string | null {
  for (const { prefix, scientist } of sections) {
    if (pathMatchesPrefix(path, prefix)) {
      return scientist;
    }
  }
  return null;
}

function resolveOutlineRange(outline: unknown): [number, number] | null {
  if (outline === false) return null;
  const rawLevel =
    typeof outline === "object" && outline !== null && "level" in outline
      ? (outline as { level?: unknown }).level
      : outline;
  if (rawLevel === false) return null;
  if (rawLevel === "deep") return [2, 6];
  if (typeof rawLevel === "number") return [rawLevel, rawLevel];
  if (
    Array.isArray(rawLevel) &&
    rawLevel.length === 2 &&
    typeof rawLevel[0] === "number" &&
    typeof rawLevel[1] === "number"
  ) {
    return [rawLevel[0], rawLevel[1]];
  }
  return [2, 3];
}

function countOutlineHeaders(outline: unknown): number {
  if (typeof document === "undefined") return 0;
  const range = resolveOutlineRange(outline);
  if (!range) return 0;
  const [minLevel, maxLevel] = range;
  const headings = document.querySelectorAll<HTMLHeadingElement>(
    ".VPDoc .vp-doc :where(h1, h2, h3, h4, h5, h6)[id]"
  );
  let count = 0;
  for (const el of headings) {
    const level = Number(el.tagName.slice(1));
    if (level >= minLevel && level <= maxLevel && el.textContent?.trim()) {
      count += 1;
    }
  }
  return count;
}

export function useDocAsideScientist() {
  const route = useRoute();
  const { frontmatter, page, site, theme } = useData();
  const domHeaderCount = ref(0);

  const refreshHeaders = () => {
    const outline = frontmatter.value.outline ?? theme.value.outline;
    domHeaderCount.value = countOutlineHeaders(outline);
  };

  onMounted(refreshHeaders);
  onContentUpdated(refreshHeaders);
  watch(
    () => route.path,
    () => {
      void nextTick(refreshHeaders);
    }
  );

  const scientist = computed((): DocAsideScientist | null => {
    const layout = frontmatter.value.layout;
    if (layout === "home" || layout === "page") return null;
    const pageClass = String(frontmatter.value.pageClass ?? "");
    if (pageClass.includes("demo-page") || pageClass.includes("knowledge-planet-page")) {
      return null;
    }

    const path = normalizeRoutePath(route.path, site.value.base);
    const isGalleryAside =
      pageClass.includes("gallery-aside-page") || isGalleryAsidePath(path, pageClass);

    if (frontmatter.value.outline === false && !isGalleryAside) return null;

    const ssrHeaderCount = Array.isArray(page.value.headers) ? page.value.headers.length : 0;
    const effectiveCount = Math.max(domHeaderCount.value, ssrHeaderCount);
    if (effectiveCount <= 0 && !isGalleryAside) return null;

    const override = frontmatter.value.scientist;
    if (override === false) return null;
    const id =
      typeof override === "string" && override.trim()
        ? override.trim()
        : resolveSectionScientistId(path);
    if (!id) return null;

    const entry = scientists[id];
    if (!entry) return null;

    return { id, name: entry.name, image: entry.image };
  });

  return { scientist };
}
