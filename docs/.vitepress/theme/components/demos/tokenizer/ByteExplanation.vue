<script setup lang="ts">
import type { TokenizerExperiment } from "./types";

const emit = defineEmits<{
  runExperiment: [experiment: TokenizerExperiment];
}>();
</script>

<template>
  <div class="tokenizer-doc">
    <p class="tokenizer-doc__lead">
      字节级分词先把文本编码为 UTF-8，再把每个字节（0–255）直接当作一个 token。词表固定只有 256 个符号，任何文字都能无损编码——这也是 GPT-2 以来 byte-level BPE 的底层地基。
    </p>

    <h4>切分轨迹图解</h4>
    <figure class="tokenizer-trace" aria-label="Byte UTF-8 字节展开示例">
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">输入字符</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__node"><code>A</code><small>U+0041 · 1 字节</small></span>
          <span class="tokenizer-trace__node"><code>数</code><small>U+6570 · 3 字节</small></span>
          <span class="tokenizer-trace__node"><code>🚀</code><small>U+1F680 · 4 字节</small></span>
        </div>
      </div>
      <div class="tokenizer-trace__arrow" aria-hidden="true">↓ UTF-8 编码展开</div>
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">Token 与 ID</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__pill is-ascii"><code>A</code><em>65</em></span>
          <span class="tokenizer-trace__pill is-hex"><code>e6</code><em>230</em></span>
          <span class="tokenizer-trace__pill is-hex"><code>95</code><em>149</em></span>
          <span class="tokenizer-trace__pill is-hex"><code>b0</code><em>176</em></span>
          <span class="tokenizer-trace__pill is-hex"><code>f0</code><em>240</em></span>
          <span class="tokenizer-trace__pill is-hex"><code>9f</code><em>159</em></span>
          <span class="tokenizer-trace__pill is-hex"><code>9a</code><em>154</em></span>
          <span class="tokenizer-trace__pill is-hex"><code>80</code><em>128</em></span>
        </div>
      </div>
      <figcaption class="tokenizer-trace__caption">
        仅 3 个字符就被展开成 8 个字节 token：ASCII 字符占 1 字节，常见汉字占 3 字节，Emoji 占 4 字节。
      </figcaption>
    </figure>

    <h4>工作原理</h4>
    <ol class="tokenizer-doc__steps">
      <li>通过 <code>TextEncoder</code> 将字符串编码为 UTF-8 字节数组。</li>
      <li>每个字节直接成为一个 token，其 ID 就是字节值本身（0–255）。</li>
      <li>ASCII 字节可直接显示原字符；多字节字符拆出的单个字节无法独立解码，以两位十六进制呈现。</li>
    </ol>

    <aside class="tokenizer-doc__try">
      <div class="tokenizer-doc__try-head">
        <strong>互动实验</strong>
        <div class="tokenizer-doc__try-actions">
          <button
            type="button"
            class="tokenizer-doc__try-btn"
            @click="emit('runExperiment', { algorithmId: 'byte', sampleId: 'mixed', viewMode: 'text' })"
          >
            载入「中英混排」观察三字节汉字 ↑
          </button>
          <button
            type="button"
            class="tokenizer-doc__try-btn"
            @click="emit('runExperiment', { algorithmId: 'byte', sampleId: 'unicode', viewMode: 'ids' })"
          >
            查看 0–255 原始 ID ↑
          </button>
        </div>
      </div>
      <p>
        对照右侧「各算法对比」中 Byte 与 Character 的柱长差距，能直观看到非拉丁文字在纯字节方案下序列膨胀了约 3 倍。
      </p>
    </aside>

    <div class="tokenizer-doc__pros-cons">
      <section class="tokenizer-doc__pros">
        <h4>优点</h4>
        <ul>
          <li>词表极小且固定（256），永远不会出现未登录词（OOV）。</li>
          <li>与语言、文字系统、生僻字与 Emoji 完全无关，天然无损可逆。</li>
        </ul>
      </section>
      <section class="tokenizer-doc__cons">
        <h4>局限</h4>
        <ul>
          <li>序列最长，中文约为字符数的 3 倍，推高 Transformer 注意力开销。</li>
          <li>单个字节几乎不携带语义，模型需消耗更多浅层容量学习拼合。</li>
        </ul>
      </section>
    </div>

    <h4>延伸阅读</h4>
    <ul class="tokenizer-doc__refs">
      <li>
        <a
          href="https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf"
          target="_blank"
          rel="noopener noreferrer"
        >
          Radford et al. 2019 — GPT-2（byte-level BPE）
        </a>
      </li>
      <li>
        <a href="https://arxiv.org/abs/2105.13626" target="_blank" rel="noopener noreferrer">
          Xue et al. 2022 — ByT5: Towards a Token-Free Future
        </a>
      </li>
    </ul>
  </div>
</template>
