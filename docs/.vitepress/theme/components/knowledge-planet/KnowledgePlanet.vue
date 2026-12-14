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
const activeTopicId = ref<string | null>(null);
const selectedPoint = ref<FlatKnowledgePoint | null>(null);

const hasFilter = computed(
  () => query.value.trim().length > 0 || activeTopicId.value !== null
);

const matchedPoints = computed(() => {
  const q = query.value.trim().toLowerCase();
  const topic = activeTopicId.value;
  if (!q && !topic) return [];
  return points.value.filter((p) => {
    const matchTopic = !topic || p.l2Id === topic;
    const matchQuery =
      !q ||
      p.title.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q) ||
      p.l2Title.toLowerCase().includes(q) ||
      p.l1Title.toLowerCase().includes(q);
    return matchTopic && matchQuery;
  });
});

const highlightIds = computed(() => new Set(matchedPoints.value.map((p) => p.id)));
const pointCount = computed(() => points.value.length);
const selectedId = computed(() => selectedPoint.value?.id ?? null);

function onSelect(point: FlatKnowledgePoint | null) {
  selectedPoint.value = point;
}

function onToggleTopic(l2Id: string) {
  activeTopicId.value = activeTopicId.value === l2Id ? null : l2Id;
  if (activeTopicId.value) {
    const first = points.value.find((p) => p.l2Id === activeTopicId.value);
    if (first) selectedPoint.value = first;
  }
}

function onFocusFirstMatch() {
  if (matchedPoints.value.length > 0) {
    selectedPoint.value = matchedPoints.value[0];
  }
}

/* ── Collapsible side panels ── */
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

function onKeydown(e: KeyboardEvent) {
  if (e.key === "Escape" && selectedPoint.value) {
    selectedPoint.value = null;
  }
}

onMounted(() => {
  applyAuto();
  window.addEventListener("resize", applyAuto, { passive: true });
  window.addEventListener("keydown", onKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", applyAuto);
  window.removeEventListener("keydown", onKeydown);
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
          <KnowledgeSearch
            v-model="query"
            :match-count="matchedPoints.length"
            :has-filter="hasFilter"
            @focus-first="onFocusFirstMatch"
          />
          <KnowledgeLeftFill
            :points="points"
            :active-topic-id="activeTopicId"
            @toggle-topic="onToggleTopic"
          />
        </div>
      </aside>

      <section class="km-page__center" aria-label="3D 知识星球舞台">
        <div class="km-page__center-stage">
          <KnowledgeSphere
            :points="points"
            :highlight-ids="highlightIds"
            :has-query="hasFilter"
            :selected-id="selectedId"
            @select="onSelect"
          />
          <KnowledgePointDetail
            v-if="selectedPoint"
            :point="selectedPoint"
            @close="selectedPoint = null"
          />
        </div>
      </section>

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
          <KnowledgeTopList
            :points="points"
            :selected-id="selectedId"
            @select="onSelect"
          />
        </div>
      </aside>
    </template>
  </div>
</template>

<style scoped>
.km-page {
  --km-surface: rgba(12, 20, 38, 0.68);
  --km-surface-2: rgba(16, 26, 48, 0.84);
  --km-border: rgba(120, 150, 200, 0.2);
  --km-glass-blur: blur(12px);

  --site-text: #dce8f6;
  --site-text-secondary: rgba(198, 218, 242, 0.88);
  --site-text-muted: rgba(148, 174, 210, 0.84);
  --site-accent: #7ec8ff;
  --site-accent-warm: #ffaa6e;
  --site-accent-cool: #b894ff;
  --site-accent-soft: rgba(126, 200, 255, 0.14);
  --site-accent-warm-soft: rgba(255, 170, 110, 0.12);
  --site-accent-cool-soft: rgba(184, 148, 255, 0.12);
  --site-secondary: #9ab4e0;
  --site-secondary-soft: rgba(120, 160, 220, 0.12);
  --site-border: rgba(100, 130, 180, 0.18);
  --site-border-strong: rgba(140, 170, 220, 0.3);
  --site-surface: var(--km-surface);

  --km-left-col: 248px;
  --km-right-col: 248px;
  --km-collapsed-rail: 2.25rem;

  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: var(--km-left-col) minmax(0, 1fr) var(--km-right-col);
  width: 100%;
  height: calc(100dvh - var(--vp-nav-height, 64px));
  min-height: 520px;
  overflow: hidden;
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

.km-page__left,
.km-page__right {
  z-index: 3;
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
  border-right: 1px solid rgba(255, 160, 100, 0.14);
  background: linear-gradient(90deg, rgba(16, 12, 28, 0.72) 0%, rgba(8, 14, 28, 0.35) 100%);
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
  inset: 0 -4% 0 -2%;
  z-index: 1;
  min-height: 0;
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

.km-page__right {
  display: flex;
  flex-direction: column;
  padding: var(--space-3) var(--space-4) var(--space-3) var(--space-3);
  border-left: 1px solid rgba(160, 130, 255, 0.16);
  background: linear-gradient(270deg, rgba(10, 14, 36, 0.72) 0%, rgba(8, 14, 28, 0.35) 100%);
}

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

/* On narrow viewports (< 900px), expanded side panels overlay the 3D stage instead of squishing it */
@media (max-width: 899px) {
  .km-page {
    display: block;
  }

  .km-page__center {
    position: absolute;
    inset: 0;
  }

  .km-page__center-stage {
    inset: 0;
  }

  .km-page__left,
  .km-page__right {
    position: absolute;
    top: 0;
    bottom: 0;
    width: min(260px, 82vw);
    background: rgba(6, 12, 26, 0.92);
    backdrop-filter: blur(16px);
  }

  .km-page__left { left: 0; }
  .km-page__right { right: 0; }

  .km-page.km-left-collapsed .km-page__left,
  .km-page.km-right-collapsed .km-page__right {
    width: var(--km-collapsed-rail);
    background: rgba(6, 12, 26, 0.48);
  }
}

.km-toggle {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.6rem;
  height: 1.6rem;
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

.km-toggle--left { right: 0.45rem; }
.km-toggle--right { left: 0.45rem; }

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
  font-size: 0.95rem;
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
