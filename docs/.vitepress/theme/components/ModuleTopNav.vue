<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute, useData, withBase } from "vitepress";
import { getModuleTopNav, type ModuleTopNavItem } from "../../module-top-navs";
import { normalizeRoutePath } from "../utils/route";

const route = useRoute();
const { site } = useData();
const navRef = ref<HTMLElement | null>(null);
const openPart = ref<string | null>(null);
const pinnedPart = ref<string | null>(null);
let closeTimer: ReturnType<typeof setTimeout> | null = null;

const normalizedPath = computed(() =>
  normalizeRoutePath(route.path, site.value.base)
);

const section = computed(() => getModuleTopNav(normalizedPath.value));

function isCurrent(href: string) {
  return normalizedPath.value === normalizeRoutePath(href);
}

function isPartActive(item: Extract<ModuleTopNavItem, { type: "part" }>) {
  return item.children.some((child) => isCurrent(child.href));
}

function href(link: string) {
  return withBase(link);
}

function closeMenuNow() {
  if (closeTimer) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }
  openPart.value = null;
  pinnedPart.value = null;
}

function openPartMenu(label: string) {
  if (closeTimer) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }
  openPart.value = label;
}

function togglePartMenu(label: string) {
  if (closeTimer) {
    clearTimeout(closeTimer);
    closeTimer = null;
  }
  // If already pinned by a prior click, clicking again closes it.
  // If only opened by hover (not pinned yet), clicking pins it open instead of snapping shut!
  if (pinnedPart.value === label) {
    closeMenuNow();
  } else {
    openPart.value = label;
    pinnedPart.value = label;
  }
}

function scheduleClosePartMenu(label: string) {
  if (pinnedPart.value === label) return;
  if (closeTimer) clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    if (pinnedPart.value !== label) openPart.value = null;
    closeTimer = null;
  }, 140);
}

function closeAfterFocus(event: FocusEvent) {
  const root = event.currentTarget as HTMLElement;
  if (!root.contains(event.relatedTarget as Node | null)) closeMenuNow();
}

function onDocumentClick(event: MouseEvent) {
  if (!openPart.value || !navRef.value) return;
  if (!navRef.value.contains(event.target as Node)) closeMenuNow();
}

watch(
  () => route.path,
  () => {
    closeMenuNow();
  }
);

onMounted(() => {
  document.addEventListener("click", onDocumentClick);
});

onUnmounted(() => {
  if (closeTimer) clearTimeout(closeTimer);
  document.removeEventListener("click", onDocumentClick);
});
</script>

<template>
  <nav
    v-if="section"
    ref="navRef"
    class="module-top-nav"
    :aria-label="`${section.id} module navigation`"
  >
    <div class="module-top-nav__track">
      <template v-for="(item, index) in section.items" :key="`${item.type}-${item.label}`">
        <span v-if="index > 0" class="module-top-nav__sep" aria-hidden="true">·</span>

        <a
          v-if="item.type === 'link'"
          class="module-top-nav__link"
          :class="{ 'module-top-nav__link--active': isCurrent(item.href) }"
          :href="href(item.href)"
          :aria-current="isCurrent(item.href) ? 'page' : undefined"
          @click="closeMenuNow"
        >
          {{ item.label }}
        </a>

        <div
          v-else
          class="module-top-nav__part"
          :class="{
            open: openPart === item.label,
            active: isPartActive(item)
          }"
          @mouseenter="openPartMenu(item.label)"
          @mouseleave="scheduleClosePartMenu(item.label)"
          @focusin="openPartMenu(item.label)"
          @focusout="closeAfterFocus"
          @keydown.esc="closeMenuNow"
        >
          <button
            type="button"
            class="module-top-nav__trigger"
            :aria-expanded="openPart === item.label"
            :aria-haspopup="true"
            @click="togglePartMenu(item.label)"
          >
            <span>{{ item.label }}</span>
            <span class="module-top-nav__caret" aria-hidden="true">▾</span>
          </button>
          <div class="module-top-nav__menu" :aria-hidden="openPart !== item.label">
            <a
              v-for="child in item.children"
              :key="child.href"
              class="module-top-nav__item"
              :class="{ 'module-top-nav__item--active': isCurrent(child.href) }"
              :href="href(child.href)"
              :aria-current="isCurrent(child.href) ? 'page' : undefined"
              @click="closeMenuNow"
            >
              {{ child.label }}
            </a>
          </div>
        </div>
      </template>
    </div>
  </nav>
</template>
