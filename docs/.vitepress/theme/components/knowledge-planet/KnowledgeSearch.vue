<script setup lang="ts">
const query = defineModel<string>({ default: "" });

const props = defineProps<{
  matchCount?: number;
  hasFilter?: boolean;
}>();

const emit = defineEmits<{
  focusFirst: [];
}>();
</script>

<template>
  <div class="km-search site-panel">
    <div class="km-search__head">
      <label class="km-search__label" for="km-search">
        <span class="km-search__icon" aria-hidden="true" />
        搜索星图
      </label>
      <span
        v-if="props.hasFilter"
        class="km-search__count"
        :class="{ 'km-search__count--empty': props.matchCount === 0 }"
        role="status"
        aria-live="polite"
      >
        {{ props.matchCount ? `${props.matchCount} 个匹配` : "无匹配结果" }}
      </span>
    </div>
    <input
      id="km-search"
      v-model="query"
      type="search"
      class="km-search__input"
      placeholder="搜索知识点或主题…"
      autocomplete="off"
      spellcheck="false"
      @keydown.enter.prevent="emit('focusFirst')"
    />
  </div>
</template>

<style scoped>
.km-search {
  flex-shrink: 0;
  padding: var(--space-2) var(--space-3);
  background: var(--km-surface);
  border-color: var(--km-border);
  backdrop-filter: var(--km-glass-blur);
  -webkit-backdrop-filter: var(--km-glass-blur);
}

.km-search__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.4rem;
  margin-bottom: 0.45rem;
}

.km-search__label {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-family: var(--site-sans);
  font-size: var(--fs-xs);
  font-weight: 600;
  color: var(--site-text-secondary);
  letter-spacing: 0.03em;
}

.km-search__count {
  font-family: var(--site-sans);
  font-size: 0.6875rem;
  font-variant-numeric: tabular-nums;
  color: var(--site-accent);
}

.km-search__count--empty {
  color: #ff9eb0;
}

.km-search__icon {
  width: 13px;
  height: 13px;
  border: 1.5px solid var(--site-secondary);
  border-radius: 50%;
  position: relative;
  opacity: 0.8;
}

.km-search__icon::after {
  content: "";
  position: absolute;
  width: 5px;
  height: 1.5px;
  background: var(--site-secondary);
  bottom: -1px;
  right: -3px;
  transform: rotate(45deg);
}

.km-search__input {
  width: 100%;
  padding: 0.5rem 0.7rem;
  font-family: var(--site-sans);
  font-size: var(--fs-sm);
  border: 1px solid var(--km-border);
  border-radius: 6px;
  background: var(--km-surface-2);
  color: var(--site-text);
  transition: border-color 0.15s, box-shadow 0.15s;
}

.km-search__input::placeholder {
  color: var(--site-text-muted);
}

.km-search__input:focus {
  outline: none;
  border-color: var(--site-accent);
  box-shadow: 0 0 0 3px var(--site-accent-soft);
}
</style>
