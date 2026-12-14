<script setup lang="ts">
import type { TokenizerExperiment } from "./types";

const emit = defineEmits<{
  runExperiment: [experiment: TokenizerExperiment];
}>();
</script>

<template>
  <div class="tokenizer-doc">
    <p class="tokenizer-doc__lead">
      字符级分词把文本拆成一个个完整的 Unicode 码点，每个字符就是一个 token。它的词表极小、覆盖面极广，代价是序列长度会显著拉长。
    </p>

    <h4>切分轨迹图解</h4>
    <figure class="tokenizer-trace" aria-label="Character Unicode 码点切分示例">
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">输入</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__node"><code>"Hi 🚀"</code><small>UTF-16 长度 5 · UTF-8 字节 7</small></span>
        </div>
      </div>
      <div class="tokenizer-trace__arrow" aria-hidden="true">↓ Array.from() 按 Unicode 码点迭代</div>
      <div class="tokenizer-trace__row">
        <span class="tokenizer-trace__tag">4 个 Token</span>
        <div class="tokenizer-trace__items">
          <span class="tokenizer-trace__pill"><code>H</code><em>字符</em></span>
          <span class="tokenizer-trace__pill"><code>i</code><em>字符</em></span>
          <span class="tokenizer-trace__pill is-muted"><code>␣</code><em>空白</em></span>
          <span class="tokenizer-trace__pill"><code>🚀</code><em>标点 / 符号</em></span>
        </div>
      </div>
      <figcaption class="tokenizer-trace__caption">
        按码点展开可以避免把 Emoji 等代理对字符拦腰截断，中英文与 Emoji 均保持 1 字符 = 1 token。
      </figcaption>
    </figure>

    <h4>工作原理</h4>
    <ol class="tokenizer-doc__steps">
      <li>使用 <code>Array.from(text)</code> 按 Unicode 码点展开文本，确保 Emoji 等代理对字符不被拆坏。</li>
      <li>每个码点独立成为一个 token，并归类为字符、标点或空白（可在「按类型」着色下查看）。</li>
      <li>真实模型会基于语料为高频字符分配词表编号；本 Demo 不构建静态字符表，因此不生成 ID。</li>
    </ol>

    <aside class="tokenizer-doc__try">
      <div class="tokenizer-doc__try-head">
        <strong>互动实验</strong>
        <div class="tokenizer-doc__try-actions">
          <button
            type="button"
            class="tokenizer-doc__try-btn"
            @click="emit('runExperiment', { algorithmId: 'character', sampleId: 'unicode', colorMode: 'kind', viewMode: 'chips' })"
          >
            载入「公式与 Emoji」并按类型着色 ↑
          </button>
          <button
            type="button"
            class="tokenizer-doc__try-btn"
            @click="emit('runExperiment', { algorithmId: 'character', sampleId: 'speech', viewMode: 'text' })"
          >
            对比「英文演讲」序列长度 ↑
          </button>
        </div>
      </div>
      <p>
        在「英文演讲」中对照右侧对比图：同一句话，Character 的 token 数比 Whitespace 多出 5 倍以上；而在「公式与 Emoji」中，🚀 依然保持为完整的 1 个 token。
      </p>
    </aside>

    <div class="tokenizer-doc__pros-cons">
      <section class="tokenizer-doc__pros">
        <h4>优点</h4>
        <ul>
          <li>词表规模小（通常数千条），几乎不存在未登录词。</li>
          <li>对拼写错误、构词变化丰富的语言天然鲁棒。</li>
        </ul>
      </section>
      <section class="tokenizer-doc__cons">
        <h4>局限</h4>
        <ul>
          <li>序列大幅变长，而标准自注意力的计算量随长度平方增长。</li>
          <li>单字符语义密度低，模型需要更深的网络才能组合出词义。</li>
        </ul>
      </section>
    </div>

    <h4>延伸阅读</h4>
    <ul class="tokenizer-doc__refs">
      <li>
        <a href="https://karpathy.github.io/2015/05/21/rnn-effectiveness/" target="_blank" rel="noopener noreferrer">
          Karpathy 2015 — The Unreasonable Effectiveness of Recurrent Neural Networks
        </a>
      </li>
      <li>
        <a href="https://arxiv.org/abs/2103.06874" target="_blank" rel="noopener noreferrer">
          Clark et al. 2022 — CANINE: Tokenization-Free Encoder
        </a>
      </li>
    </ul>
  </div>
</template>
