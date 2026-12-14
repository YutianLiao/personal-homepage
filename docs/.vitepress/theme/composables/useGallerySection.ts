import { computed } from "vue";
import { useRoute, useData } from "vitepress";
import {
  gallerySections,
  type GallerySection,
  getGallerySection,
  getGallerySectionForPath,
  isGalleryAsidePath
} from "../../gallery-sections";
import { normalizeRoutePath } from "../utils/route";

export function useGallerySection() {
  const route = useRoute();
  const { site, frontmatter } = useData();

  const normalizedPath = computed(() =>
    normalizeRoutePath(route.path, site.value.base)
  );

  const section = computed(() => getGallerySectionForPath(normalizedPath.value));

  const showGalleryAside = computed(() =>
    isGalleryAsidePath(normalizedPath.value, frontmatter.value.pageClass as string | undefined)
  );

  return { normalizedPath, section, showGalleryAside, getGallerySection };
}

export { getGallerySection, gallerySections, getGallerySectionForPath, isGalleryAsidePath, type GallerySection };
