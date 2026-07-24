<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { useKnowledgeData } from "./useKnowledgeData";
import KnowledgeNebulaBg from "./KnowledgeNebulaBg.vue";
import KnowledgeLegend from "./KnowledgeLegend.vue";
import KnowledgeSearch from "./KnowledgeSearch.vue";
import KnowledgeSphere from "./KnowledgeSphere.vue";
import KnowledgeTopList from "./KnowledgeTopList.vue";
import KnowledgeLeftFill from "./KnowledgeLeftFill.vue";
import KnowledgePointDetail from "./KnowledgePointDetail.vue";
import type { FlatKnowledgePoint } from "./types";

const { loading, error, points } = useKnowledgeData();
const query = ref("");
const selectedPoint = ref<FlatKnowledgePoint | null>(null);

const hasQuery = computed(() => query.value.trim().length > 0);

const highlightIds = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return new Set<string>();
  const ids = points.value
    .filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.l2Title.toLowerCase().includes(q)
    )
    .map((p) => p.id);
  return new Set(ids);
});

const pointCount = computed(() => points.value.length);
const selectedId = computed(() => selectedPoint.value?.id ?? null);

function onSelect(point: FlatKnowledgePoint | null) {
  selectedPoint.value = point;
}

/* ── Collapsible side panels ──
 * Wide windows default to expanded; below the threshold both collapse.
 * Once the user toggles a side, that side respects their choice on later
 * resize (we only auto-flip sides the user has not touched). */
const COLLAPSE_THRESHOLD = 1100;
const leftCollapsed = ref(false);
const rightCollapsed = ref(false);
const userToggledLeft = ref(false);
const userToggledRight = ref(false);

function applyAuto() {
  const narrow = window.innerWidth < COLLAPSE_THRESHOLD;
  if (!userToggledLeft.value) leftCollapsed.value = narrow;
  if (!userToggledRight.value) rightCollapsed.value = narrow;
}

function toggleLeft() {
  leftCollapsed.value = !leftCollapsed.value;
  userToggledLeft.value = true;
}

function toggleRight() {
  rightCollapsed.value = !rightCollapsed.value;
  userToggledRight.value = true;
}

onMounted(() => {
  applyAuto();
  window.addEventListener("resize", applyAuto, { passive: true });
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", applyAuto);
});
</script>

<template>
  <div
    class="km-page"
    :class="{
      'km-left-collapsed': leftCollapsed,
      'km-right-collapsed': rightCollapsed,
    }"
  >
    <KnowledgeNebulaBg />

    <p v-if="loading" class="km-page__status">加载知识星球…</p>
    <p v-else-if="error" class="km-page__error">{{ error }}</p>

    <template v-else>
      <aside class="km-page__left">
        <button
          type="button"
          class="km-toggle km-toggle--left"
          :aria-label="leftCollapsed ? '展开左栏' : '折叠左栏'"
          :aria-expanded="!leftCollapsed"
          @click="toggleLeft"
        >
          <span class="km-toggle__chevron" aria-hidden="true">{{ leftCollapsed ? "›" : "‹" }}</span>
        </button>
        <div class="km-panel-content">
          <KnowledgeLegend :point-count="pointCount" />
          <KnowledgeSearch v-model="query" />
          <KnowledgeLeftFill :points="points" />
        </div>
      </aside>

      <main class="km-page__center">
        <div class="km-page__center-stage">
          <KnowledgeSphere
            :points="points"
            :highlight-ids="highlightIds"
            :has-query="hasQuery"
            :selected-id="selectedId"
            @select="onSelect"
          />
          <KnowledgePointDetail
            v-if="selectedPoint"
            :point="selectedPoint"
            @close="selectedPoint = null"
          />
        </div>
      </main>

      <aside class="km-page__right">
        <button
          type="button"
          class="km-toggle km-toggle--right"
          :aria-label="rightCollapsed ? '展开右栏' : '折叠右栏'"
          :aria-expanded="!rightCollapsed"
          @click="toggleRight"
        >
          <span class="km-toggle__chevron" aria-hidden="true">{{ rightCollapsed ? "‹" : "›" }}</span>
        </button>
        <div class="km-panel-content">
          <KnowledgeTopList :points="points" />
        </div>
      </aside>
    </template>
  </div>
</template>

<style scoped>
.km-page {
  /* Astro UXDS / mission-dashboard inspired tokens */
  --km-surface: rgba(12, 20, 38, 0.62);
  --km-surface-2: rgba(16, 26, 48, 0.78);
  --km-border: rgba(120, 150, 200, 0.18);
  --km-glass-blur: blur(12px);

  --site-text: #d8e4f2;
  --site-text-secondary: rgba(190, 210, 235, 0.85);
  --site-text-muted: rgba(130, 155, 190, 0.75);
  --site-accent: #7ec8ff;
  --site-accent-warm: #ffaa6e;
  --site-accent-cool: #b894ff;
  --site-accent-soft: rgba(126, 200, 255, 0.12);
  --site-accent-warm-soft: rgba(255, 170, 110, 0.1);
  --site-accent-cool-soft: rgba(184, 148, 255, 0.1);
  --site-secondary: #9ab4e0;
  --site-secondary-soft: rgba(120, 160, 220, 0.1);
  --site-border: rgba(100, 130, 180, 0.16);
  --site-border-strong: rgba(140, 170, 220, 0.28);
  --site-surface: var(--km-surface);

  /* Side column widths — collapse to a thin rail holding the toggle. */
  --km-left-col: 236px;
  --km-right-col: 240px;
  --km-collapsed-rail: 2.25rem;

  position: fixed;
  inset: var(--vp-nav-height, 64px) 0 0 0;
  z-index: 1;
  display: grid;
  grid-template-columns: var(--km-left-col) minmax(360px, 1fr) var(--km-right-col);
  min-width: var(--site-min-width, 1024px);
  overflow-x: auto;
  overflow-y: hidden;
  background: #03060e;
  transition: grid-template-columns 0.22s ease;
}

.km-page.km-left-collapsed {
  --km-left-col: var(--km-collapsed-rail);
}

.km-page.km-right-collapsed {
  --km-right-col: var(--km-collapsed-rail);
}

.km-page__left,
.km-page__center,
.km-page__right {
  position: relative;
  min-height: 0;
  height: 100%;
  overflow: hidden;
}

/* 左右栏必须高于中心舞台：center-stage 向两侧溢出（inset 负值）会盖住
 * 左栏顶区（看起来「左栏更矮」）并挡住左栏折叠按钮；右栏在 DOM 更后所以原先仍可点。 */
.km-page__left,
.km-page__right {
  z-index: 2;
}

.km-page__center {
  z-index: 1;
  display: flex;
  min-width: 0;
  overflow: visible;
}

.km-page__left {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-3) var(--space-3) var(--space-4);
  border-right: 1px solid rgba(255, 160, 100, 0.12);
  background: linear-gradient(90deg, rgba(24, 14, 28, 0.55) 0%, transparent 100%);
}

.km-panel-content {
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  gap: var(--space-2);
  min-height: 0;
  height: 100%;
}

.km-page__left .km-panel-content > :last-child {
  flex: 1 1 auto;
  min-height: 0;
}

.km-page__center-stage {
  position: absolute;
  inset: 0 -5% 0 -3%;
  z-index: 1;
  min-height: 0;
  /* 溢出到侧栏的区域不抢点击，侧栏折叠按钮可点 */
  pointer-events: none;
}

.km-page__center-stage :deep(.knowledge-sphere),
.km-page__center-stage :deep(.km-detail) {
  pointer-events: auto;
}

.km-page__center-stage :deep(.knowledge-sphere) {
  width: 100%;
  height: 100%;
}

.km-page__center :deep(.knowledge-sphere) {
  position: relative;
  z-index: 1;
}

.km-page__right {
  display: flex;
  flex-direction: column;
  padding: var(--space-3) var(--space-4) var(--space-3) var(--space-3);
  border-left: 1px solid rgba(160, 130, 255, 0.14);
  background: linear-gradient(270deg, rgba(10, 14, 36, 0.55) 0%, transparent 100%);
}

/* Collapsed: hide panel content, center the toggle in the rail. */
.km-page.km-left-collapsed .km-page__left,
.km-page.km-right-collapsed .km-page__right {
  padding: 0;
  align-items: center;
  justify-content: center;
}

.km-page.km-left-collapsed .km-page__left .km-panel-content,
.km-page.km-right-collapsed .km-page__right .km-panel-content {
  display: none;
}

/* Toggle buttons — always visible, anchored to the inner edge of each panel. */
.km-toggle {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 999px;
  border: 1px solid var(--km-border);
  background: var(--km-surface-2);
  color: var(--site-text-secondary);
  cursor: pointer;
  pointer-events: auto;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.km-toggle:hover {
  background: var(--site-accent-soft);
  border-color: var(--site-accent);
  color: var(--site-accent);
}

.km-toggle--left {
  right: 0.5rem;
}

.km-toggle--right {
  left: 0.5rem;
}

/* Collapsed: center the toggle in the thin rail. */
.km-page.km-left-collapsed .km-toggle--left {
  right: auto;
  left: 50%;
  transform: translate(-50%, -50%);
}

.km-page.km-right-collapsed .km-toggle--right {
  left: auto;
  right: 50%;
  transform: translate(50%, -50%);
}

.km-toggle__chevron {
  font-size: 0.9rem;
  line-height: 1;
}

.km-page__status,
.km-page__error {
  grid-column: 1 / -1;
  place-self: center;
  font-family: var(--site-sans);
  font-size: var(--fs-sm);
  color: var(--site-text-muted);
  z-index: 2;
}

.km-page__error {
  color: #ff8a9e;
}
</style>
