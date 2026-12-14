<script setup lang="ts">
import { computed, inject, onUnmounted, ref, watch } from "vue";
import { useData, useRoute, withBase } from "vitepress";
import { getGallerySection } from "../../gallery-sections";
import { normalizeRoutePath, pathMatchesPrefix } from "../utils/route";

const props = withDefaults(
  defineProps<{
    sectionId: string;
    screenMenu?: boolean;
  }>(),
  { screenMenu: false }
);

const closeScreen = inject<(() => void) | undefined>("close-screen", undefined);

const route = useRoute();
const { site } = useData();
const open = ref(false);
let closeTimer: ReturnType<typeof setTimeout> | null = null;

const section = computed(() => getGallerySection(props.sectionId));

const normalizedPath = computed(() =>
  normalizeRoutePath(route.path, site.value.base)
);

const active = computed(() =>
  section.value?.activePrefixes.some((prefix) =>
    pathMatchesPrefix(normalizedPath.value, prefix)
  ) ?? false
);

function isItemActive(link: string) {
  return pathMatchesPrefix(normalizedPath.value, link);
}

function openNow() {
  if (closeTimer) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }
  open.value = true;
}

function closeNow() {
  if (closeTimer) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }
  open.value = false;
}

function scheduleClose() {
  if (closeTimer) clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    open.value = false;
    closeTimer = null;
  }, 140);
}

watch(
  () => route.path,
  () => {
    closeNow();
  }
);

onUnmounted(() => {
  if (closeTimer) clearTimeout(closeTimer);
});

function closeAfterFocus(event: FocusEvent) {
  const root = event.currentTarget as HTMLElement;
  if (!root.contains(event.relatedTarget as Node | null)) closeNow();
}
</script>

<template>
  <!-- Desktop dropdown nav group -->
  <div
    v-if="section && !screenMenu"
    class="gallery-nav-group"
    :class="{ active, open }"
    @mouseenter="openNow"
    @mouseleave="scheduleClose"
    @focusin="openNow"
    @focusout="closeAfterFocus"
    @keydown.esc="closeNow"
  >
    <a
      class="gallery-nav-group__label"
      :href="withBase(section.link)"
      :aria-current="active ? 'page' : undefined"
      :aria-expanded="open"
      @click="closeNow"
    >
      {{ section.title }}
    </a>
    <div class="gallery-nav-group__menu" :aria-hidden="!open">
      <p class="gallery-nav-group__menu-eyebrow">{{ section.eyebrow }}</p>
      <a
        v-for="(item, index) in section.items"
        :key="item.link"
        class="gallery-nav-group__item"
        :href="withBase(item.link)"
        @click="closeNow"
      >
        <span class="gallery-nav-group__thumb">
          <img
            :src="withBase(item.cover)"
            width="128"
            height="80"
            alt=""
            loading="lazy"
            decoding="async"
          />
        </span>
        <span class="gallery-nav-group__item-body">
          <span class="gallery-nav-group__item-index">
            {{ String(index + 1).padStart(2, "0") }}
          </span>
          <span class="gallery-nav-group__item-title">{{ item.title }}</span>
        </span>
      </a>
    </div>
  </div>

  <!-- Mobile drawer (VPNavScreen) grouped section links -->
  <div v-else-if="section && screenMenu" class="gallery-screen-group">
    <a
      class="gallery-screen-group__title"
      :class="{ active }"
      :href="withBase(section.link)"
      @click="closeScreen?.()"
    >
      {{ section.title }}
    </a>
    <ul class="gallery-screen-group__list" role="list">
      <li v-for="item in section.items" :key="item.link">
        <a
          class="gallery-screen-group__link"
          :class="{ active: isItemActive(item.link) }"
          :href="withBase(item.link)"
          @click="closeScreen?.()"
        >
          {{ item.title }}
        </a>
      </li>
    </ul>
  </div>
</template>
