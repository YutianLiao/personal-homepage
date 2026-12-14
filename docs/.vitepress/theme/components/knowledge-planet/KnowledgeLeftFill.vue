<script setup lang="ts">
import { computed } from "vue";
import { KP_FORMULAS } from "virtual:kp-formulas";
import type { FlatKnowledgePoint } from "./types";

const props = defineProps<{
  points: FlatKnowledgePoint[];
  activeTopicId?: string | null;
}>();

const emit = defineEmits<{
  toggleTopic: [l2Id: string];
}>();

const topGroups = computed(() => {
  const total = props.points.length;
  if (total === 0) return [];

  const map = new Map<string, { title: string; count: number; sum: number }>();
  for (const p of props.points) {
    const g = map.get(p.l2Id) ?? { title: p.l2Title, count: 0, sum: 0 };
    g.count += 1;
    g.sum += p.familiarity;
    map.set(p.l2Id, g);
  }

  return [...map.entries()]
    .map(([id, g]) => ({
      id,
      title: g.title,
      count: g.count,
      share: Math.round((g.count / total) * 100),
      avg: Math.round(g.sum / g.count)
    }))
    .sort((a, b) => b.share - a.share || b.avg - a.avg)
    .slice(0, 5);
});
</script>

<template>
  <div class="km-left-fill">
    <section class="km-topics site-panel" aria-label="主题分布 TOP5">
      <div class="km-topics__head">
        <p class="km-topics__label">主题分布 TOP5</p>
        <button
          v-if="activeTopicId"
          type="button"
          class="km-topics__clear"
          @click="emit('toggleTopic', activeTopicId)"
        >
          重置
        </button>
      </div>
      <ul class="km-topics__list">
        <li v-for="(g, i) in topGroups" :key="g.id" class="km-topics__item">
          <button
            type="button"
            class="km-topics__btn"
            :class="{ 'is-active': activeTopicId === g.id }"
            :aria-pressed="activeTopicId === g.id"
            :title="`点击筛选「${g.title}」（${g.count} 个节点，平均熟悉度 ${g.avg}%）`"
            @click="emit('toggleTopic', g.id)"
          >
            <div class="km-topics__row">
              <span class="km-topics__name">{{ g.title }}</span>
              <span class="km-topics__meta">{{ g.share }}% · 均 {{ g.avg }}</span>
            </div>
            <span class="km-topics__bar-track" aria-hidden="true">
              <span
                class="km-topics__bar"
                :class="`km-topics__bar--tone-${i}`"
                :style="{ width: `${g.share}%` }"
              />
            </span>
          </button>
        </li>
      </ul>
    </section>

    <section class="km-formulas" aria-label="数学公式拾遗">
      <p class="km-formulas__label">公式拾遗</p>
      <ul class="km-formulas__list">
        <li v-for="(item, i) in KP_FORMULAS" :key="i" class="km-formulas__item">
          <div class="km-formulas__math" v-html="item.html" />
          <span class="km-formulas__tag">{{ item.label }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.km-left-fill {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  overflow: hidden;
}

.km-topics {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: var(--space-2) var(--space-3);
  background: var(--km-surface);
  border-color: var(--km-border);
  backdrop-filter: var(--km-glass-blur);
  -webkit-backdrop-filter: var(--km-glass-blur);
}

.km-topics__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 0.4rem;
  flex-shrink: 0;
}

.km-topics__label,
.km-formulas__label {
  margin: 0;
  flex-shrink: 0;
  font-family: var(--site-sans);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--site-text-muted);
}

.km-formulas__label {
  margin-bottom: 0.45rem;
}

.km-topics__clear {
  border: none;
  background: transparent;
  padding: 0.05rem 0.3rem;
  font-family: var(--site-sans);
  font-size: 0.6875rem;
  color: var(--site-accent);
  cursor: pointer;
}

.km-topics__clear:hover {
  text-decoration: underline;
}

.km-topics__list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  flex: 1 1 0;
  min-height: 0;
  justify-content: space-between;
  overflow-y: auto;
  scrollbar-width: thin;
}

.km-topics__item {
  display: flex;
  flex: 1 1 0;
  min-height: 2.3rem;
}

.km-topics__btn {
  width: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 0.32rem;
  padding: 0.25rem 0.35rem;
  border: 1px solid transparent;
  border-radius: 5px;
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.km-topics__btn:hover {
  background: rgba(126, 200, 255, 0.09);
}

.km-topics__btn.is-active {
  background: rgba(126, 200, 255, 0.16);
  border-color: rgba(126, 200, 255, 0.42);
}

.km-topics__row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.35rem;
}

.km-topics__name {
  font-family: var(--site-sans);
  font-size: var(--fs-xs);
  color: var(--site-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.km-topics__meta {
  font-family: var(--site-sans);
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  color: var(--site-text-muted);
  white-space: nowrap;
}

.km-topics__bar-track {
  display: block;
  height: 3px;
  border-radius: 1.5px;
  background: rgba(80, 110, 150, 0.24);
  overflow: hidden;
}

.km-topics__bar {
  display: block;
  height: 100%;
  border-radius: inherit;
  opacity: 0.88;
  max-width: 100%;
  transition: width 0.25s ease;
}

.km-topics__bar--tone-0 { background: linear-gradient(90deg, #ff9a62 0%, #6ec4ff 100%); }
.km-topics__bar--tone-1 { background: linear-gradient(90deg, #9b8aff 0%, #5ee0c0 100%); }
.km-topics__bar--tone-2 { background: linear-gradient(90deg, #ffb45a 0%, #c49bff 100%); }
.km-topics__bar--tone-3 { background: linear-gradient(90deg, #6ec4ff 0%, #9b8aff 100%); }
.km-topics__bar--tone-4 { background: linear-gradient(90deg, #5ee0c0 0%, #ff9a62 100%); }

.km-formulas {
  flex-shrink: 0;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--site-panel-radius, 6px);
  background: rgba(12, 22, 42, 0.48);
  border: 1px solid var(--km-border);
}

.km-formulas__list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.km-formulas__item {
  padding: 0.35rem 0.2rem;
  border-bottom: 1px solid rgba(110, 160, 230, 0.12);
}

.km-formulas__item:last-child {
  border-bottom: none;
}

.km-formulas__math {
  font-size: 0.72rem;
  color: rgba(215, 232, 255, 0.96);
  overflow-x: auto;
}

.km-formulas__math :deep(.katex) {
  font-size: 0.95em;
}

.km-formulas__math :deep(.katex-display) {
  margin: 0;
  text-align: left;
}

.km-formulas__tag {
  display: block;
  margin-top: 0.2rem;
  font-family: var(--site-sans);
  font-size: 0.6875rem;
  letter-spacing: 0.04em;
  color: var(--site-text-muted);
}
</style>
