<script setup lang="ts">
import { computed, ref } from "vue";
import type { Difficulty } from "./types";
import { DIFFICULTIES, DIFFICULTY_META, MIXED_SPECIMEN } from "./difficulty";
import { formatTimeShort } from "./composables/useSudokuRecords";

type Choice = Difficulty | "all";

const props = defineProps<{
  completedCount: number;
  puzzleCount?: number;
  bankCounts?: Record<string, number>;
  byDifficulty: Record<Difficulty, number>;
  bestByDifficulty: Partial<Record<Difficulty, number>>;
  globalBestMs: number | null;
  averageMs: number | null;
  loading?: boolean;
  initialDifficulty?: Choice;
}>();

const emit = defineEmits<{
  newChallenge: [difficulty: Choice];
  historyChallenge: [];
  openRecords: [];
  openHof: [];
}>();

const difficulty = ref<Choice>(props.initialDifficulty ?? "all");

const options = computed(() => [
  {
    value: "all" as Choice,
    zh: "随机",
    en: "Any",
    level: 0,
    bank: props.puzzleCount ?? 0,
    done: props.completedCount,
    best: props.globalBestMs,
    cluesRange: "21–40 已知数",
    desc: "从全部四档公开题库中随机抽取，优先分配你尚未解过的题目。",
    specimen: MIXED_SPECIMEN,
  },
  ...DIFFICULTIES.map((d) => ({
    value: d as Choice,
    zh: DIFFICULTY_META[d].zh,
    en: DIFFICULTY_META[d].en,
    level: DIFFICULTY_META[d].level,
    bank: props.bankCounts?.[d] ?? 0,
    done: props.byDifficulty[d] ?? 0,
    best: props.bestByDifficulty[d] ?? null,
    cluesRange: DIFFICULTY_META[d].cluesRange,
    desc: DIFFICULTY_META[d].desc,
    specimen: DIFFICULTY_META[d].specimen,
  })),
]);

const activeOption = computed(
  () => options.value.find((o) => o.value === difficulty.value) ?? options.value[0]
);

const specimenCells = computed(() =>
  activeOption.value.specimen.split("").map((ch) => Number(ch) || 0)
);

const specimenClueCount = computed(
  () => specimenCells.value.filter((n) => n > 0).length
);

function specimenCellClass(i: number, d: number) {
  const r = Math.floor(i / 9);
  const c = i % 9;
  return {
    "is-filled": d > 0,
    "is-box-r": r % 3 === 2 && r < 8,
    "is-box-c": c % 3 === 2 && c < 8,
  };
}

function onLevelKey(e: KeyboardEvent, index: number) {
  const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"];
  if (!keys.includes(e.key)) return;
  e.preventDefault();
  const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1;
  const next = (index + dir + options.value.length) % options.value.length;
  difficulty.value = options.value[next].value;
  const group = (e.currentTarget as HTMLElement).parentElement;
  (group?.children[next] as HTMLElement | undefined)?.focus();
}
</script>

<template>
  <div class="sudoku-lobby">
    <div class="sudoku-lobby__hero">
      <section class="sudoku-lobby__main" aria-labelledby="sudoku-lobby-title">
        <header class="sudoku-lobby__intro">
          <h2 id="sudoku-lobby-title" class="sudoku-section-title">选择难度，开启计时挑战</h2>
          <p>
            内置 <strong>{{ props.puzzleCount ? props.puzzleCount.toLocaleString() : "5,200" }}</strong>
            道来自 Sudoku Exchange 与 Hi Sudoku 的公开题库，系统会优先抽取尚未完成的题目。
          </p>
        </header>

        <div class="sudoku-levels" role="radiogroup" aria-label="选择难度">
          <button
            v-for="(opt, index) in options"
            :key="opt.value"
            type="button"
            role="radio"
            class="sudoku-level"
            :class="[`sudoku-level--${opt.value}`, { 'is-active': difficulty === opt.value }]"
            :aria-checked="difficulty === opt.value"
            :tabindex="difficulty === opt.value ? 0 : -1"
            @click="difficulty = opt.value"
            @keydown="onLevelKey($event, index)"
          >
            <span class="sudoku-level__pips" aria-hidden="true">
              <template v-if="opt.level > 0">
                <i v-for="n in 4" :key="n" :class="{ 'is-on': n <= opt.level }" />
              </template>
              <template v-else>
                <i v-for="n in 4" :key="n" class="is-mixed" />
              </template>
            </span>
            <span class="sudoku-level__name">{{ opt.zh }}</span>
            <span class="sudoku-level__en">{{ opt.en }}</span>
            <span class="sudoku-level__meta">
              <span>{{ opt.bank ? opt.bank.toLocaleString() : "—" }} 题</span>
              <span>已解 {{ opt.done }}</span>
            </span>
            <span class="sudoku-level__best">
              {{ opt.best != null ? `最快 ${formatTimeShort(opt.best)}` : "尚无纪录" }}
            </span>
          </button>
        </div>

        <div class="sudoku-lobby__actions">
          <button
            type="button"
            class="sudoku-btn sudoku-btn--primary sudoku-btn--lg"
            :disabled="props.loading"
            @click="emit('newChallenge', difficulty)"
          >
            {{ props.loading ? "正在抽取题面…" : `开始「${activeOption.zh}」挑战` }}
          </button>
          <button
            type="button"
            class="sudoku-btn sudoku-btn--ghost sudoku-btn--lg"
            :disabled="props.loading || props.completedCount === 0"
            @click="emit('historyChallenge')"
          >
            重玩已完成的题
          </button>
        </div>
        <p v-if="props.completedCount === 0" class="sudoku-lobby__hint">
          完成第一题后即可开启历史重玩模式，反复刷新自己的单题最快用时。
        </p>

        <div class="sudoku-lobby__stats">
          <dl>
            <div>
              <dt>累计完成</dt>
              <dd>{{ props.completedCount }}<small>题</small></dd>
            </div>
            <div>
              <dt>个人最快</dt>
              <dd>{{ props.globalBestMs != null ? formatTimeShort(props.globalBestMs) : "—" }}</dd>
            </div>
            <div>
              <dt>平均最佳</dt>
              <dd>{{ props.averageMs != null ? formatTimeShort(props.averageMs) : "—" }}</dd>
            </div>
          </dl>
          <div class="sudoku-lobby__links">
            <button type="button" class="sudoku-link" @click="emit('openHof')">对比世锦赛纪录</button>
            <button type="button" class="sudoku-link" @click="emit('openRecords')">全部记录 →</button>
          </div>
        </div>
      </section>

      <!-- Responsive Clue-Density Specimen Card -->
      <figure class="sudoku-specimen" aria-label="所选难度题面密度示意">
        <div class="sudoku-specimen__head">
          <span class="sudoku-badge" :class="`sudoku-badge--${activeOption.value}`">
            {{ activeOption.zh }}<small>{{ activeOption.en }}</small>
          </span>
          <span class="sudoku-specimen__clues">{{ activeOption.cluesRange }}</span>
        </div>

        <div class="sudoku-specimen__grid" aria-hidden="true">
          <span
            v-for="(d, i) in specimenCells"
            :key="i"
            :class="specimenCellClass(i, d)"
          >{{ d || "" }}</span>
        </div>

        <figcaption class="sudoku-specimen__foot">
          <p class="sudoku-specimen__desc">{{ activeOption.desc }}</p>
          <span class="sudoku-specimen__ratio">示例盘面：{{ specimenClueCount }} / 81 已知</span>
        </figcaption>
      </figure>
    </div>

    <!-- Concise Editorial Guide -->
    <section class="sudoku-guide" aria-labelledby="sudoku-guide-title">
      <div class="sudoku-guide__head">
        <h2 id="sudoku-guide-title" class="sudoku-section-title">玩法与操作速览</h2>
        <span class="sudoku-guide__note">支持纯键盘流畅操作，也适配触控数字盘</span>
      </div>
      <div class="sudoku-guide__grid">
        <article class="sudoku-guide__card">
          <span class="sudoku-guide__num" aria-hidden="true">01</span>
          <h3>规则与即时冲突</h3>
          <p>在空格中填入 1–9，使每行、每列、每个 3×3 宫内数字互不重复。填入与现有盘面冲突的数字时会即时标红提醒。</p>
        </article>
        <article class="sudoku-guide__card">
          <span class="sudoku-guide__num" aria-hidden="true">02</span>
          <h3>候选笔记联动</h3>
          <p>按 <kbd>N</kbd> 切换笔记模式标记候选数；填入正式数字时，同行、同列与同宫中的相同候选会被自动擦除，选中数字时对应候选也会同步高亮。</p>
        </article>
        <article class="sudoku-guide__card">
          <span class="sudoku-guide__num" aria-hidden="true">03</span>
          <h3>键盘快捷键</h3>
          <ul class="sudoku-keys">
            <li><span><kbd>←</kbd><kbd>↑</kbd><kbd>→</kbd><kbd>↓</kbd></span>移动焦点</li>
            <li><span><kbd>1</kbd>–<kbd>9</kbd></span>填数 / 笔记</li>
            <li><span><kbd>N</kbd></span>切换笔记</li>
            <li><span><kbd>⌫</kbd></span>擦除当前格</li>
            <li><span><kbd>⌘/Ctrl</kbd><kbd>Z</kbd></span>撤销上一步</li>
            <li><span><kbd>Enter</kbd></span>提交答案</li>
          </ul>
        </article>
      </div>
    </section>
  </div>
</template>
