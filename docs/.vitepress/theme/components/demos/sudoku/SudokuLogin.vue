<script setup lang="ts">
import { ref } from "vue";
import { withBase } from "vitepress";
import { useSudokuAuth } from "./composables/useSudokuAuth";

const props = defineProps<{ puzzleCount?: number }>();
const emit = defineEmits<{ success: [] }>();
const { login, enterGuestMode } = useSudokuAuth();

/** Classic 9x9 specimen (Wikipedia); index 2 highlights the deduced "4" with row/col guides. */
const MINI = "530070000600195000098000060800060003400803001700020006060000280000419005000080079"
  .split("")
  .map(Number);
const ACCENT_INDEX = 2;

const password = ref("");
const error = ref(false);
const shaking = ref(false);
const busy = ref(false);

function miniCellClass(i: number, d: number) {
  const r = Math.floor(i / 9);
  const c = i % 9;
  const ar = Math.floor(ACCENT_INDEX / 9);
  const ac = ACCENT_INDEX % 9;
  const inCross = i !== ACCENT_INDEX && (r === ar || c === ac || (Math.floor(r / 3) === 0 && Math.floor(c / 3) === 0));
  return {
    "is-given": d > 0,
    "is-accent": i === ACCENT_INDEX,
    "is-cross": inCross,
    "is-box-r": r % 3 === 2 && r < 8,
    "is-box-c": c % 3 === 2 && c < 8,
  };
}

function startAsGuest() {
  enterGuestMode();
  emit("success");
}

async function submit() {
  if (busy.value || !password.value) return;
  busy.value = true;
  error.value = false;
  const ok = await login(password.value);
  busy.value = false;
  if (ok) {
    emit("success");
    return;
  }
  error.value = true;
  shaking.value = true;
  window.setTimeout(() => {
    shaking.value = false;
  }, 420);
}
</script>

<template>
  <div class="sudoku-login">
    <div class="sudoku-login__crumb">
      <a :href="withBase('/demos/')" class="sudoku-crumb">← Demo 总览</a>
    </div>

    <section
      class="sudoku-login__card"
      :class="{ 'is-shaking': shaking }"
      aria-labelledby="sudoku-login-title"
    >
      <div class="sudoku-login__art" aria-hidden="true">
        <div class="sudoku-login__art-head">
          <span>SPECIMEN · 9×9</span>
          <span>R1 · C3 → 4</span>
        </div>
        <div class="sudoku-mini">
          <span
            v-for="(d, i) in MINI"
            :key="i"
            :class="miniCellClass(i, d)"
          >{{ i === ACCENT_INDEX ? 4 : d || "" }}</span>
        </div>
        <p class="sudoku-login__art-caption">
          {{ props.puzzleCount ? props.puzzleCount.toLocaleString() : "5,200" }} 道公开题库 · 四档难度 · 离线本地成绩
        </p>
      </div>

      <div class="sudoku-login__body">
        <p class="sudoku-eyebrow">Interactive Demo · Logic Puzzle</p>
        <h1 id="sudoku-login-title" class="sudoku-login__title site-page-title">Sudoku Lab</h1>
        <p class="sudoku-login__lede">
          专注无干扰的经典 9×9 数独计时实验室。直接以访客身份开始试玩，或输入口令解锁个人工作区。
        </p>

        <button type="button" class="sudoku-btn sudoku-btn--primary sudoku-btn--block sudoku-login__guest" @click="startAsGuest">
          免密进入 · 访客试玩
        </button>

        <div class="sudoku-login__divider"><span>或使用口令解锁</span></div>

        <form class="sudoku-login__form" @submit.prevent="submit">
          <label class="sudoku-login__label" for="sudoku-password">口令</label>
          <div class="sudoku-login__row">
            <input
              id="sudoku-password"
              v-model="password"
              class="sudoku-input"
              type="password"
              autocomplete="current-password"
              placeholder="输入解锁口令"
              :aria-invalid="error"
              aria-describedby="sudoku-login-error"
              @input="error = false"
            />
            <button
              type="submit"
              class="sudoku-btn sudoku-btn--ghost"
              :disabled="busy || !password"
            >
              {{ busy ? "验证中…" : "解锁" }}
            </button>
          </div>
          <p
            v-if="error"
            id="sudoku-login-error"
            class="sudoku-login__error"
            role="alert"
          >
            口令不正确，请重试或直接点击上方「访客试玩」。
          </p>
        </form>

        <ul class="sudoku-login__rules">
          <li><strong>一镜到底计时</strong>：开局即启动毫秒表，中途不可暂停；离开页面视为放弃。</li>
          <li><strong>单次提交校验</strong>：填满全部 81 格后提交，全部正确即写入最佳纪录与历史。</li>
          <li><strong>隐私本地存储</strong>：成绩保存在本机浏览器，支持 JSON 备份与本地文件同步。</li>
        </ul>
      </div>
    </section>
  </div>
</template>
