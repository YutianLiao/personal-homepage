<script setup lang="ts">
import type { TokenizerExperiment } from "./types";

const emit = defineEmits<{
  runExperiment: [experiment: TokenizerExperiment];
}>();
</script>

<template>
  <div class="tokenizer-doc">
    <p class="tokenizer-doc__lead">
      WordPiece 是 BERT 系列采用的子词算法。与 BPE 推理时逐步合并不同，它更像「查词典」：对每个单词，从左到右贪心地匹配词表中最长的子串。非词首片段统一加上
      <code>##</code> 标记，例如 <code>tokenization</code> → <code>token</code> + <code>##ization</code>。
    </p>

    <h4>最长前缀匹配图解</h4>
    <figure class="tokenizer-trace" aria-label="WordPiece 贪心最长匹配轨迹">
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">1. 词首查找</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__pill is-miss"><code>tokenization</code><em>✗</em></span>
          <span class="tokenizer-trace__pill is-miss"><code>tokenizatio</code><em>✗</em></span>
          <span class="tokenizer-trace__pill is-muted"><code>…</code></span>
          <span class="tokenizer-trace__pill is-accent"><code>token</code><em>✓ 命中词首</em></span>
        </div>
      </div>
      <div class="tokenizer-trace__arrow" aria-hidden="true">↓ 剩余子串 ization 加上 ## 续接前缀继续匹配</div>
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">2. 词中续接</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__pill is-accent"><code>##ization</code><em>✓ 命中续接</em></span>
        </div>
      </div>
      <div class="tokenizer-trace__arrow" aria-hidden="true">↓ 遇词表外符号（如 🚀）整词回退</div>
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">3. 未登录兜底</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__pill is-warn"><code>🚀</code><em>→ [UNK]</em></span>
        </div>
      </div>
      <figcaption class="tokenizer-trace__caption">
        <code>##</code> 标记让解码器明确区分「新词开头」与「紧接前一子词」，但任何无法命中的字符都会让整个词退化为不可逆的 <code>[UNK]</code>。
      </figcaption>
    </figure>

    <h4>工作原理</h4>
    <ol class="tokenizer-doc__steps">
      <li><strong>基础切分</strong>：先按空白与标点断开文本、隔离单个汉字，并全部转为小写（uncased 版本）。</li>
      <li><strong>最长匹配</strong>：从完整单词开始查词表，未命中就从末尾逐字符截短，直到命中为止。</li>
      <li><strong>续接切分</strong>：命中的片段输出为 token，剩余部分加上 <code>##</code> 前缀后重复查找。</li>
      <li><strong>未知兜底</strong>：若某一步任何前缀都无法命中，整个单词整体替换为 <code>[UNK]</code>。</li>
    </ol>
    <p>
      本 Demo 加载真实的 <strong>bert-base-uncased</strong> 词表（30,522 个 token）。单个长度为 <em>L</em> 的单词最坏需要 O(<em>L</em>²) 次查表，整句约为 O(<em>n</em> · <em>L</em>)。
    </p>

    <aside class="tokenizer-doc__try">
      <div class="tokenizer-doc__try-head">
        <strong>互动实验</strong>
        <div class="tokenizer-doc__try-actions">
          <button
            type="button"
            class="tokenizer-doc__try-btn"
            @click="emit('runExperiment', { algorithmId: 'wordpiece', text: 'tokenization unbelievably transformers subwording', viewMode: 'chips' })"
          >
            测试长英文词 ## 续接 ↑
          </button>
          <button
            type="button"
            class="tokenizer-doc__try-btn"
            @click="emit('runExperiment', { algorithmId: 'wordpiece', sampleId: 'unicode', colorMode: 'kind', viewMode: 'text' })"
          >
            载入「公式与 Emoji」看 [UNK] ↑
          </button>
        </div>
      </div>
      <p>
        点击上方实验按钮，直观观察英文长词如何被拆为词根与 <code>##</code> 后缀，以及 🚀 这类未收录符号为何丢失原文变成 <code>[UNK]</code>。
      </p>
    </aside>

    <div class="tokenizer-doc__pros-cons">
      <section class="tokenizer-doc__pros">
        <h4>优点</h4>
        <ul>
          <li>词表体积适中（3 万级），英文词根与后缀切分效果出色。</li>
          <li><code>##</code> 前缀使词首与词中位置一目了然，便于分析与还原。</li>
          <li>与 BERT / DistilBERT 等经典编码器模型生态完全对齐。</li>
        </ul>
      </section>
      <section class="tokenizer-doc__cons">
        <h4>局限</h4>
        <ul>
          <li>uncased 版本会丢失大小写语义（如 <code>Apple</code> 与 <code>apple</code> 同形）。</li>
          <li>英文原生词表对生僻汉字与 Emoji 覆盖不足，易产生 <code>[UNK]</code> 信息损失。</li>
          <li>贪心最长匹配只保证局部最优，不考虑整词的全局联合概率。</li>
        </ul>
      </section>
    </div>

    <h4>延伸阅读</h4>
    <ul class="tokenizer-doc__refs">
      <li>
        <a href="https://research.google/pubs/japanese-and-korean-voice-search/" target="_blank" rel="noopener noreferrer">
          Schuster &amp; Nakajima 2012 — Japanese and Korean Voice Search
        </a>
      </li>
      <li>
        <a href="https://arxiv.org/abs/1810.04805" target="_blank" rel="noopener noreferrer">
          Devlin et al. 2019 — BERT: Pre-training of Deep Bidirectional Transformers
        </a>
      </li>
      <li>
        <a href="https://huggingface.co/bert-base-uncased" target="_blank" rel="noopener noreferrer">
          Hugging Face — bert-base-uncased
        </a>
      </li>
    </ul>
  </div>
</template>
